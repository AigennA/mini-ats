import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { t } from '@/i18n/sv'
import { JOBS_VIEW_STORAGE_KEY, QUERY } from '@/config'
import { useRepositories } from '@/data/RepositoriesContext'
import { useCurrentCompany } from '@/lib/company'
import { useAsync } from '@/lib/useAsync'
import { jobsSummary } from '@/domain/overview'
import {
  DEFAULT_JOBS_VIEW,
  DEFAULT_JOB_FILTER,
  JOB_FILTERS,
  JOB_VIEWS,
  filterJobs,
  nextStatus,
  searchJobs,
  type JobFilter,
  type JobValues,
  type JobsView,
} from '@/domain/jobs'
import type { Job } from '@/lib/types'
import type { JobWithCount } from '@/data/repositories'
import Drawer from '@/components/Drawer'
import JobCard from '@/components/JobCard'
import JobsTable from '@/components/JobsTable'
import JobForm from '@/components/JobForm'
import JobDetails from '@/components/JobDetails'
import { Button, EmptyState, ErrorText, Field, StatusMessage, ToggleGroup, controlClass } from '@/components/ui'

function readView(): JobsView {
  try {
    const stored = localStorage.getItem(JOBS_VIEW_STORAGE_KEY)
    return JOB_VIEWS.includes(stored as JobsView) ? (stored as JobsView) : DEFAULT_JOBS_VIEW
  } catch {
    return DEFAULT_JOBS_VIEW
  }
}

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

  const [query, setQuery] = useState('')
  const [view, setView] = useState<JobsView>(readView)
  const changeView = (next: JobsView) => {
    setView(next)
    try {
      localStorage.setItem(JOBS_VIEW_STORAGE_KEY, next)
    } catch {
      // privat läge: valet gäller bara den här sessionen
    }
  }

  const actionsFor = (job: JobWithCount) => ({
    onOpen: () => setViewing(job),
    onEdit: () => setEditing(job),
    onToggleStatus: () => toggleStatus(job),
  })

  const visible = searchJobs(filterJobs(jobs ?? [], filter), query)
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

      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-64">
          <Field label={t.jobs.search} hideLabel>
            {(p) => (
              <input
                {...p}
                type="search"
                placeholder={t.jobs.search}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className={controlClass}
              />
            )}
          </Field>
        </div>
        <ToggleGroup
          label={t.jobs.filterLabel}
          options={JOB_FILTERS.map((value) => ({ value, label: t.jobs.filters[value] }))}
          value={filter}
          onChange={setFilter}
        />
        <div className="sm:ml-auto">
          <ToggleGroup
            label={t.jobs.viewLabel}
            options={JOB_VIEWS.map((value) => ({ value, label: t.jobs.views[value] }))}
            value={view}
            onChange={changeView}
          />
        </div>
      </div>

      <StatusMessage>{status}</StatusMessage>
      <ErrorText>{loadError ? t.jobs.loadFailed : actionError}</ErrorText>

      {loading ? (
        <p className="text-sm text-fg-muted">{t.app.loading}</p>
      ) : visible.length === 0 ? (
        loadError ? null : (
          <EmptyState>{jobs?.length ? t.jobs.emptyFiltered : t.jobs.empty}</EmptyState>
        )
      ) : view === 'list' ? (
        <JobsTable jobs={visible} now={now} actionsFor={actionsFor} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((job) => (
            <JobCard key={job.id} job={job} now={now} {...actionsFor(job)} />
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
