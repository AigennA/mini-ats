import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { t } from '@/i18n/sv'
import { QUERY, ROUTES } from '@/config'
import { useRepositories } from '@/data/RepositoriesContext'
import { useCurrentCompany } from '@/lib/company'
import { useAsync } from '@/lib/useAsync'
import { formatDate } from '@/lib/format'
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

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">{t.jobs.title}</h1>
        <Button variant="primary" onClick={() => setEditing('new')}>
          {t.jobs.new}
        </Button>
      </div>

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
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((job) => (
            <li
              key={job.id}
              className="flex flex-col rounded-xl border border-line bg-surface p-4 shadow-sm transition duration-150 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold wrap-break-word">
                  <button
                    type="button"
                    onClick={() => setViewing(job)}
                    aria-label={t.jobs.showDetails(job.title)}
                    className="text-left underline-offset-2 hover:underline"
                  >
                    {job.title}
                  </button>
                </h2>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
                    job.status === 'open' ? 'bg-success-soft text-success' : 'bg-subtle text-fg-muted'
                  }`}
                >
                  {t.jobs.status[job.status]}
                </span>
              </div>
              <p className="mt-1 text-sm text-fg-muted">
                {[job.location, t.jobs.created(formatDate(job.created_at))].filter(Boolean).join(' · ')}
              </p>
              <Link
                to={`${ROUTES.candidates}?${QUERY.job}=${job.id}`}
                className="mt-3 w-fit text-sm text-fg underline underline-offset-2 hover:no-underline"
              >
                {t.jobs.candidateCount(job.candidateCount)}
              </Link>
              <div className="mt-auto flex flex-wrap gap-2 pt-4">
                <Button onClick={() => setEditing(job)} aria-label={`${t.app.edit}: ${job.title}`}>
                  {t.app.edit}
                </Button>
                <Button onClick={() => toggleStatus(job)}>
                  {job.status === 'open' ? t.jobs.close : t.jobs.reopen}
                </Button>
              </div>
            </li>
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
