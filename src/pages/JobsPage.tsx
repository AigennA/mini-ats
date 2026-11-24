import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { t } from '@/i18n/sv'
import { QUERY } from '@/config'
import { useRepositories } from '@/data/RepositoriesContext'
import { useCurrentCompany } from '@/lib/company'
import { useAsync } from '@/lib/useAsync'
import { jobsSummary } from '@/domain/overview'
import JobCard from '@/components/JobCard'
import { DEFAULT_JOB_FILTER, JOB_FILTERS, filterJobs, nextStatus, type JobFilter, type JobValues } from '@/domain/jobs'
import type { Job } from '@/lib/types'
import Drawer from '@/components/Drawer'
import JobForm from '@/components/JobForm'
import JobDetails from '@/components/JobDetails'
import type { JobWithCount } from '@/data/repositories'
import { Button, EmptyState, ErrorText, StatusMessage } from '@/components/ui'

export default function JobsPage() {
  const company = useCurrentCompany()
  const { jobs: repo } = useRepositories()
  const load = useCallback(() => repo.list(company.id), [repo, company.id])
  const { data: jobs, error: loadError, loading, reload } = useAsync(load)

  const [filter, setFilter] = useState<JobFilter>(DEFAULT_JOB_FILTER)
  // "Nytt jobb" styrs av ?new=1, så att det kan öppnas med en länk (t.ex. från tavlans
  // tomma läge) och parametern försvinner när formuläret stängs.
  const [params, setParams] = useSearchParams()
  const [editingJob, setEditingJob] = useState<Job | null>(null)
  const editing: Job | 'new' | null = params.has(QUERY.create) ? 'new' : editingJob
  const setEditing = (value: Job | 'new' | null) => {
    setEditingJob(value === 'new' ? null : value)
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value === 'new') next.set(QUERY.create, '1')
        else next.delete(QUERY.create)
        return next
      },
      { replace: value !== 'new' },
    )
  }
  const [viewing, setViewing] = useState<JobWithCount | null>(null)
  const [status, setStatus] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)

  const editFromDetails = (job: Job) => {
    setViewing(null)
    setEditing(job)
  }

  const save = async (values: JobValues) => {
    if (editing === 'new') await repo.create(company.id, values)
    else if (editing) await repo.update(editing.id, values)
    setEditing(null)
    setStatus(t.jobs.saved)
    await reload()
  }

  const toggleStatus = async (job: Job) => {
    setActionError(null)
    try {
      await repo.setStatus(job.id, nextStatus(job.status))
      await reload()
    } catch {
      setActionError(t.jobs.statusFailed)
    }
  }

  const visible = filterJobs(jobs ?? [], filter)
  const summary = jobsSummary(jobs ?? [])
  // Räknas vid varje rendering, så att åldern stämmer även efter att nya jobb lagts till.
  const now = new Date()

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{t.jobs.title}</h1>
        <Button variant="primary" onClick={() => setEditing('new')}>
          {t.jobs.new}
        </Button>
      </div>

      {jobs && jobs.length > 0 && (
        <dl aria-label={t.jobs.stats.label} className="grid grid-cols-3 gap-3">
          {(
            [
              [t.jobs.stats.open, summary.openJobs],
              [t.jobs.stats.inProcess, summary.inProcess],
              [t.jobs.stats.hired, summary.hired],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="rounded-xl border border-line bg-surface px-4 py-3 shadow-sm">
              <dt className="text-xs font-medium text-fg-muted">{label}</dt>
              <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div
        role="group"
        aria-label={t.jobs.filterLabel}
        className="flex gap-1 rounded-lg bg-subtle p-1 text-sm sm:w-fit"
      >
        {JOB_FILTERS.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className={`min-h-9 flex-1 rounded-md px-3 sm:flex-none ${
              filter === value ? 'bg-surface font-medium shadow-sm' : 'text-fg-muted hover:text-fg'
            }`}
          >
            {t.jobs.filters[value]}
          </button>
        ))}
      </div>

      <StatusMessage>{status}</StatusMessage>
      <ErrorText>{loadError ? t.jobs.loadFailed : actionError}</ErrorText>

      {loading ? (
        <p className="text-sm text-fg-muted">{t.app.loading}</p>
      ) : visible.length === 0 ? (
        loadError ? null : (
          <EmptyState>{jobs?.length ? t.jobs.emptyFiltered : t.jobs.empty}</EmptyState>
        )
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              now={now}
              onOpen={() => setViewing(job)}
              onEdit={() => setEditing(job)}
              onToggleStatus={() => toggleStatus(job)}
            />
          ))}
        </ul>
      )}

      {viewing && (
        <Drawer title={viewing.title} onClose={() => setViewing(null)}>
          <JobDetails job={viewing} onEdit={() => editFromDetails(viewing)} />
        </Drawer>
      )}

      {editing && (
        <Drawer title={editing === 'new' ? t.jobs.newTitle : t.jobs.editTitle} onClose={() => setEditing(null)}>
          <JobForm initial={editing === 'new' ? undefined : editing} onSubmit={save} />
        </Drawer>
      )}
    </div>
  )
}
