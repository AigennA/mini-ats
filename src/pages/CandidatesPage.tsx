import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { t } from '@/i18n/sv'
import { QUERY, RETENTION_MONTHS } from '@/config'
import { isRetentionDue, lastActivityAt } from '@/domain/privacy'
import { useRepositories } from '@/data/RepositoriesContext'
import { useCurrentCompany } from '@/lib/company'
import { useAsync } from '@/lib/useAsync'
import { formatDate } from '@/lib/format'
import { filterCandidates, type CandidateValues } from '@/domain/candidates'
import { stageLabel } from '@/domain/stages'
import Drawer from '@/components/Drawer'
import CandidateForm from '@/components/CandidateForm'
import CandidatePanel from '@/components/CandidatePanel'
import Avatar from '@/components/Avatar'
import { AiBadge, CvBadge } from '@/components/Badges'
import { attachCv } from '@/data/attachCv'
import CvDropZone from '@/components/CvDropZone'
import { clearCvDraft, peekCvDraft, type CvDraft } from '@/data/cvDraft'
import { Button, EmptyState, ErrorText, Field, StatusMessage, controlClass } from '@/components/ui'

export default function CandidatesPage() {
  const company = useCurrentCompany()
  const repos = useRepositories()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  // Formuläret styrs av ?new=1, så att det kan öppnas med en länk (t.ex. från tavlans tomma läge)
  // och parametern försvinner när det stängs.
  const creating = params.has(QUERY.create)
  const setCreating = (open: boolean) => setParam(QUERY.create, open ? '1' : null)
  const [actionError, setActionError] = useState<string | null>(null)
  // Utkast från ett CV (spec 002), också när tavlan skickade hit ett. Läses i en initierare och
  // töms i en effekt, så att React i StrictMode (två anrop) inte tappar det.
  const [draft, setDraft] = useState<CvDraft | null>(() => peekCvDraft())
  useEffect(() => clearCvDraft(), [])
  const closeForm = () => {
    setDraft(null)
    setCreating(false)
  }
  const openDraft = (next: CvDraft) => {
    setDraft(next)
    setCreating(true)
  }

  const openCandidateId = params.get(QUERY.candidate)

  const loadCandidates = useCallback(() => repos.candidates.list(company.id), [repos, company.id])
  const loadJobs = useCallback(() => repos.jobs.list(company.id), [repos, company.id])
  const candidates = useAsync(loadCandidates)
  const jobs = useAsync(loadJobs)

  // Ett jobb-id i adressen som inte hör till det här företaget (gammal länk, borttaget jobb)
  // ignoreras, annars skulle alla kandidater döljas utan synligt filter.
  const requestedJobId = params.get(QUERY.job)
  const jobId = requestedJobId && jobs.data?.some((j) => j.id === requestedJobId) ? requestedJobId : null

  const jobTitles = useMemo(() => new Map((jobs.data ?? []).map((j) => [j.id, j.title])), [jobs.data])
  const all = candidates.data ?? []
  const visible = filterCandidates(all, { query, jobId })
  const now = useMemo(() => new Date(), [])
  const retentionDue = (c: (typeof all)[number]) => isRetentionDue(lastActivityAt(c), now, RETENTION_MONTHS)
  const anyRetentionDue = all.some(retentionDue)

  // Flera nycklar ändras i ett anrop. react-routers `prev` är adressen från senaste renderingen,
  // så två anrop i samma flöde (t.ex. efter en await) skulle annars skriva över varandra.
  const updateParams = (changes: Record<string, string | null>, replace = false) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        return next
      },
      { replace },
    )
  const setParam = (key: string, value: string | null) => updateParams({ [key]: value }, key === QUERY.job)

  // Kandidaten sparas först. Om kopplingen till jobbet sedan misslyckas stängs formuläret ändå,
  // så att ett nytt försök inte skapar en dubblett, och felet visas medan kandidaten öppnas.
  const create = async (values: CandidateValues, selectedJobId: string | null, cv: File | null) => {
    setActionError(null)
    const candidate = await repos.candidates.create(company.id, values)
    // Samma princip för CV:t: kandidaten finns redan, så ett fel här visas i stället för att stoppa.
    if (cv) {
      try {
        await attachCv(repos, company.id, candidate.id, cv)
      } catch {
        setActionError(t.cv.errors.uploadFailed)
      }
    }
    if (selectedJobId) {
      try {
        await repos.applications.create({ companyId: company.id, candidateId: candidate.id, jobId: selectedJobId })
      } catch {
        setActionError(t.candidates.addToJobFailed)
      }
    }
    closeForm()
    await candidates.reload()
    // Stäng formuläret och öppna kandidaten i samma ändring, annars kommer ?new=1 tillbaka.
    updateParams({ [QUERY.create]: null, [QUERY.candidate]: candidate.id })
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">{t.candidates.title}</h1>
        <Button variant="primary" onClick={() => setCreating(true)}>
          {t.candidates.new}
        </Button>
      </div>

      <CvDropZone onParsed={openDraft} />

      <div className="grid gap-3 sm:grid-cols-[1fr_16rem]">
        <Field label={t.candidates.search}>
          {(p) => (
            <input
              {...p}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={controlClass}
            />
          )}
        </Field>
        <Field label={t.candidates.jobFilter}>
          {(p) => (
            <select
              {...p}
              value={jobId ?? ''}
              onChange={(e) => setParam(QUERY.job, e.target.value || null)}
              className={controlClass}
            >
              <option value="">{t.candidates.allJobs}</option>
              {(jobs.data ?? []).map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>

      <ErrorText>{candidates.error ? t.candidates.loadFailed : actionError}</ErrorText>
      <StatusMessage visuallyHidden>
        {candidates.loading ? '' : t.candidates.count(visible.length, all.length)}
      </StatusMessage>
      {anyRetentionDue && (
        <p className="rounded-md border border-line bg-subtle px-3 py-2 text-sm">{t.privacy.retentionHint}</p>
      )}

      {candidates.loading ? (
        <p className="text-sm text-fg-muted">{t.app.loading}</p>
      ) : visible.length === 0 ? (
        candidates.error ? null : (
          <EmptyState>{all.length ? t.candidates.emptyFiltered : t.candidates.empty}</EmptyState>
        )
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
          {visible.map((c) => {
            const due = retentionDue(c)
            const hasCv = Boolean(c.cv_path)
            const descId = `candidate-${c.id}-badges`
            // Märkena är aria-hidden; samma information läses upp en gång som knappens beskrivning.
            const description = [
              hasCv ? t.board.hasCv : t.board.noCv,
              ...c.applications.flatMap((a) =>
                a.ai_score === null
                  ? []
                  : [t.candidates.aiForJob(jobTitles.get(a.job_id) ?? t.panel.unknownJob, a.ai_score)],
              ),
            ].join('. ')
            return (
              // relative: den dolda beskrivningen (sr-only) stannar i raden och breddar inte sidan.
              <li key={c.id} className="relative">
                <span id={descId} className="sr-only">
                  {description}
                </span>
                <button
                  type="button"
                  aria-describedby={descId}
                  onClick={() => setParam(QUERY.candidate, c.id)}
                  aria-label={
                    due
                      ? `${t.candidates.open(c.full_name)}, ${t.privacy.retentionBadge}`
                      : t.candidates.open(c.full_name)
                  }
                  className="grid w-full gap-1 px-4 py-3 text-left hover:bg-subtle md:grid-cols-[1fr_2fr_auto] md:items-center md:gap-4"
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <Avatar name={c.full_name} />
                    <span className="font-semibold">{c.full_name}</span>
                    <CvBadge hasCv={hasCv} />
                    {due && (
                      <span className="rounded-full border border-control px-2 py-0.5 text-xs text-fg-muted">
                        {t.privacy.retentionBadge}
                      </span>
                    )}
                  </span>
                  <span className="flex flex-wrap gap-1.5 text-xs">
                    {c.applications.length === 0 ? (
                      <span className="text-fg-muted">{t.candidates.noJobs}</span>
                    ) : (
                      c.applications.map((a) => (
                        // Jobbet och dess AI-betyg radbryts tillsammans.
                        <span key={a.job_id} className="inline-flex max-w-full items-center gap-1">
                          <span className="min-w-0 rounded-full bg-subtle px-2 py-0.5 text-fg">
                            {jobTitles.get(a.job_id) ?? t.panel.unknownJob} · {stageLabel(a.stage)}
                          </span>
                          {a.ai_score !== null && <AiBadge score={a.ai_score} />}
                        </span>
                      ))
                    )}
                  </span>
                  <span className="text-xs text-fg-muted">{formatDate(c.created_at)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {creating && (
        <Drawer title={t.candidates.newTitle} onClose={closeForm}>
          <CandidateForm jobs={jobs.data ?? []} prefill={draft ?? undefined} onSubmit={create} />
        </Drawer>
      )}

      {openCandidateId && (
        <CandidatePanel
          key={openCandidateId}
          candidateId={openCandidateId}
          jobs={jobs.data ?? []}
          onClose={() => setParam(QUERY.candidate, null)}
          onChanged={candidates.reload}
          onDeleted={async () => {
            setParam(QUERY.candidate, null)
            await candidates.reload()
          }}
        />
      )}
    </div>
  )
}
