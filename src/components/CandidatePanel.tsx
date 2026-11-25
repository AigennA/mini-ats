import { useCallback, useMemo, useState } from 'react'
import { t } from '@/i18n/sv'
import { useRepositories } from '@/data/RepositoriesContext'
import { useCurrentCompany } from '@/lib/company'
import { useAsync } from '@/lib/useAsync'
import { formatDateTime } from '@/lib/format'
import { describeActivity } from '@/domain/activity'
import { STAGES, stageLabel } from '@/domain/stages'
import type { CandidateValues } from '@/domain/candidates'
import { buildCandidateExport, exportFileName } from '@/domain/privacy'
import { downloadJson } from '@/lib/download'
import type { Job, Stage } from '@/lib/types'
import Drawer from './Drawer'
import CandidateForm from './CandidateForm'
import CvSection from './CvSection'
import Avatar from './Avatar'
import AiAssessment from './AiAssessment'
import { Button, ErrorText, Field, StatusMessage, controlClass } from './ui'

type Props = {
  candidateId: string
  jobs: Job[]
  onClose: () => void
  onChanged: () => Promise<void> | void
  onDeleted: () => Promise<void> | void
}

export default function CandidatePanel({ candidateId, jobs, onClose, onChanged, onDeleted }: Props) {
  const company = useCurrentCompany()
  const repos = useRepositories()

  const loadCandidate = useCallback(() => repos.candidates.get(candidateId), [repos, candidateId])
  const loadApplications = useCallback(() => repos.applications.listForCandidate(candidateId), [repos, candidateId])
  const loadActivities = useCallback(() => repos.activities.listForCandidate(candidateId), [repos, candidateId])
  const candidate = useAsync(loadCandidate)
  const applications = useAsync(loadApplications)
  const activities = useAsync(loadActivities)

  const [editing, setEditing] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [newJobId, setNewJobId] = useState('')
  const [confirm, setConfirm] = useState<{ kind: 'candidate' } | { kind: 'application'; id: string } | null>(null)

  const jobTitles = useMemo(() => new Map(jobs.map((j) => [j.id, j.title])), [jobs])
  const jobsWithDescription = useMemo(() => new Set(jobs.filter((j) => j.description?.trim()).map((j) => j.id)), [jobs])
  const appliedJobIds = new Set((applications.data ?? []).map((a) => a.job_id))
  const availableJobs = jobs.filter((j) => j.status === 'open' && !appliedJobIds.has(j.id))

  // Kör en ändring, laddar om det som påverkas och visar fel/status.
  const run = async (action: () => Promise<void>, success = '') => {
    setError(null)
    try {
      await action()
      setStatus(success)
      await Promise.all([applications.reload(), activities.reload(), onChanged()])
    } catch {
      setError(t.panel.updateFailed)
    }
  }

  const updateProfile = async (values: CandidateValues) => {
    await repos.candidates.update(candidateId, values)
    setEditing(false)
    setStatus(t.candidates.saved)
    await Promise.all([candidate.reload(), onChanged()])
  }

  const changeStage = (id: string, stage: Stage) =>
    run(() => repos.applications.setStage(id, stage), t.panel.stageSaved(stageLabel(stage)))

  const addToJob = () =>
    run(async () => {
      await repos.applications.create({ companyId: company.id, candidateId, jobId: newJobId })
      setNewJobId('')
    })

  const removeApplication = (id: string) =>
    run(async () => {
      await repos.applications.remove(id)
      setConfirm(null)
    })

  // GDPR art. 15 och 20: allt om kandidaten som en fil, skapad i webbläsaren.
  // Hela historiken hämtas på nytt (panelen visar bara de senaste), och saknas något
  // laddas ingenting ner hellre än en ofullständig fil.
  const [exporting, setExporting] = useState(false)
  const exportData = async () => {
    const c = candidate.data
    if (!c) return
    setError(null)
    setStatus('')
    setExporting(true)
    try {
      const [allApplications, allActivities] = await Promise.all([
        repos.applications.listForCandidate(candidateId),
        repos.activities.listAllForCandidate(candidateId),
      ])
      const now = new Date()
      downloadJson(
        exportFileName(c.full_name, now),
        buildCandidateExport({
          candidate: c,
          applications: allApplications,
          activities: allActivities,
          jobTitles,
          exportedAt: now,
        }),
      )
      setStatus(t.privacy.exported(c.full_name))
    } catch {
      setError(t.privacy.exportFailed)
    } finally {
      setExporting(false)
    }
  }

  // CV-filen tas bort först (GDPR): går det inte, finns kandidaten kvar så att inga
  // personuppgifter blir kvar i lagringen utan en rad som pekar på dem.
  const deleteCandidate = async () => {
    setError(null)
    try {
      const cvPath = candidate.data?.cv_path
      if (cvPath) await repos.cvs.remove(cvPath)
      await repos.candidates.remove(candidateId)
      await onDeleted()
    } catch {
      setError(t.candidates.deleteFailed)
    }
  }

  const c = candidate.data

  return (
    <Drawer
      title={c?.full_name ?? t.app.loading}
      leading={c ? <Avatar name={c.full_name} size="md" /> : undefined}
      onClose={onClose}
    >
      {candidate.loading ? (
        <p className="text-sm text-fg-muted">{t.app.loading}</p>
      ) : !c ? (
        <ErrorText>{t.candidates.loadFailed}</ErrorText>
      ) : (
        <div className="space-y-8">
          <StatusMessage>{status}</StatusMessage>
          <ErrorText>{error}</ErrorText>

          <section aria-labelledby="panel-profile" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 id="panel-profile" className="font-medium">
                {t.panel.profile}
              </h3>
              {!editing && <Button onClick={() => setEditing(true)}>{t.app.edit}</Button>}
            </div>
            {editing ? (
              <div className="space-y-3">
                <CandidateForm jobs={jobs} initial={c} showJobPicker={false} onSubmit={updateProfile} />
                <Button onClick={() => setEditing(false)}>{t.app.cancel}</Button>
              </div>
            ) : (
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                {c.email && (
                  <>
                    <dt className="text-fg-muted">{t.candidates.fields.email}</dt>
                    <dd className="break-all">
                      <a href={`mailto:${c.email}`} className="underline underline-offset-2">
                        {c.email}
                      </a>
                    </dd>
                  </>
                )}
                {c.phone && (
                  <>
                    <dt className="text-fg-muted">{t.candidates.fields.phone}</dt>
                    <dd>
                      <a href={`tel:${c.phone}`} className="underline underline-offset-2">
                        {c.phone}
                      </a>
                    </dd>
                  </>
                )}
                {c.linkedin_url && (
                  <>
                    <dt className="text-fg-muted">{t.candidates.fields.linkedin}</dt>
                    <dd>
                      <a
                        href={c.linkedin_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline underline-offset-2"
                      >
                        {t.panel.linkedinOpen}
                      </a>
                    </dd>
                  </>
                )}
              </dl>
            )}
            {/* Anteckningarna är ofta det viktigaste i profilen, så de får en egen, tydlig yta. */}
            {!editing && c.notes && (
              <section
                aria-labelledby="panel-notes"
                className="rounded-lg border border-line border-l-4 border-l-primary bg-subtle p-3"
              >
                <h4 id="panel-notes" className="mb-1 flex items-center gap-1.5 text-sm font-semibold">
                  <svg
                    aria-hidden="true"
                    width="16"
                    height="16"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="text-primary"
                  >
                    <path d="M5 3h10v14H5zM8 7h4M8 10h4M8 13h2" />
                  </svg>
                  {t.candidates.fields.notes}
                </h4>
                <p className="text-sm whitespace-pre-wrap text-fg">{c.notes}</p>
              </section>
            )}
          </section>

          <CvSection companyId={company.id} candidateId={c.id} cvPath={c.cv_path} onChanged={candidate.reload} />

          <section aria-labelledby="panel-jobs" className="space-y-3">
            <h3 id="panel-jobs" className="font-medium">
              {t.panel.applications}
            </h3>
            {(applications.data ?? []).length === 0 ? (
              <p className="text-sm text-fg-muted">{t.panel.noApplications}</p>
            ) : (
              <ul className="space-y-3">
                {(applications.data ?? []).map((a) => {
                  const title = jobTitles.get(a.job_id) ?? t.panel.unknownJob
                  return (
                    <li key={a.id} className="space-y-2 rounded-md border border-line p-3">
                      <p className="text-sm font-medium">{title}</p>
                      <div className="flex flex-wrap items-end gap-2">
                        <div className="min-w-40 flex-1">
                          <Field label={t.panel.stage(title)} hideLabel>
                            {(p) => (
                              <select
                                {...p}
                                value={a.stage}
                                onChange={(e) => changeStage(a.id, e.target.value as Stage)}
                                className={controlClass}
                              >
                                {STAGES.map((s) => (
                                  <option key={s} value={s}>
                                    {stageLabel(s)}
                                  </option>
                                ))}
                              </select>
                            )}
                          </Field>
                        </div>
                        {confirm?.kind === 'application' && confirm.id === a.id ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm">{t.panel.confirmRemove}</span>
                            {/* Fokus flyttas hit när knappen som öppnade bekräftelsen försvinner. */}
                            <Button variant="danger" autoFocus onClick={() => removeApplication(a.id)}>
                              {t.app.confirmDelete}
                            </Button>
                            <Button onClick={() => setConfirm(null)}>{t.app.cancel}</Button>
                          </div>
                        ) : (
                          <Button
                            onClick={() => setConfirm({ kind: 'application', id: a.id })}
                            aria-label={`${t.panel.removeFromJob}: ${title}`}
                          >
                            {t.panel.removeFromJob}
                          </Button>
                        )}
                      </div>
                      <AiAssessment
                        application={a}
                        jobTitle={title}
                        jobHasDescription={jobsWithDescription.has(a.job_id)}
                        hasCv={Boolean(c.cv_path)}
                        onScored={() => Promise.all([applications.reload(), onChanged()]).then(() => undefined)}
                      />
                    </li>
                  )
                })}
              </ul>
            )}

            {availableJobs.length > 0 && (
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-40 flex-1">
                  <Field label={(applications.data ?? []).length > 0 ? t.panel.chooseAnotherJob : t.panel.chooseJob}>
                    {(p) => (
                      <select
                        {...p}
                        value={newJobId}
                        onChange={(e) => setNewJobId(e.target.value)}
                        className={controlClass}
                      >
                        <option value="">{t.panel.chooseJobPlaceholder}</option>
                        {availableJobs.map((j) => (
                          <option key={j.id} value={j.id}>
                            {j.title}
                          </option>
                        ))}
                      </select>
                    )}
                  </Field>
                </div>
                <Button onClick={addToJob} disabled={!newJobId}>
                  {t.panel.add}
                </Button>
              </div>
            )}
          </section>

          <section aria-labelledby="panel-activity" className="space-y-3">
            <h3 id="panel-activity" className="font-medium">
              {t.panel.activity}
            </h3>
            {(activities.data ?? []).length === 0 ? (
              <p className="text-sm text-fg-muted">{t.panel.noActivity}</p>
            ) : (
              <ol className="space-y-2 border-l-2 border-line pl-4 text-sm">
                {(activities.data ?? []).map((act) => (
                  <li key={act.id}>
                    <p>{describeActivity(act, jobTitles)}</p>
                    <p className="text-xs text-fg-muted">
                      {act.actor_name ?? t.panel.unknownActor} ·{' '}
                      <time dateTime={act.created_at}>{formatDateTime(act.created_at)}</time>
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="border-t border-line pt-4">
            {confirm?.kind === 'candidate' ? (
              <div className="space-y-2">
                <p className="text-sm">{t.panel.confirmDeleteCandidate}</p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="danger" autoFocus onClick={deleteCandidate}>
                    {t.app.confirmDelete}
                  </Button>
                  <Button onClick={() => setConfirm(null)}>{t.app.cancel}</Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button onClick={exportData} disabled={exporting}>
                  {exporting ? t.privacy.exporting : t.privacy.export}
                </Button>
                <Button variant="danger" onClick={() => setConfirm({ kind: 'candidate' })}>
                  {t.panel.deleteCandidate}
                </Button>
              </div>
            )}
          </section>
        </div>
      )}
    </Drawer>
  )
}
