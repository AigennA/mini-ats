import { t } from '@/i18n/sv'
import { trimToNull, type Validation } from './validation'
import type { JobStatus } from '@/lib/types'

export type JobFilter = JobStatus | 'all'
export const JOB_FILTERS: JobFilter[] = ['open', 'closed', 'all']
export const DEFAULT_JOB_FILTER: JobFilter = 'open'

export function filterJobs<T extends { status: JobStatus }>(jobs: T[], filter: JobFilter): T[] {
  return filter === 'all' ? jobs : jobs.filter((job) => job.status === filter)
}

export function searchJobs<T extends { title: string; location: string | null }>(jobs: T[], query: string): T[] {
  const needle = query.trim().toLocaleLowerCase('sv')
  if (!needle) return jobs
  return jobs.filter((j) => [j.title, j.location].some((v) => v?.toLocaleLowerCase('sv').includes(needle)))
}

export const JOB_VIEWS = ['cards', 'list'] as const
export type JobsView = (typeof JOB_VIEWS)[number]
export const DEFAULT_JOBS_VIEW: JobsView = 'cards'

export const nextStatus = (status: JobStatus): JobStatus => (status === 'open' ? 'closed' : 'open')

export type JobInput = { title: string; location: string; description: string }
export type JobValues = { title: string; location: string | null; description: string | null }

export function validateJob(input: JobInput): Validation<JobValues, keyof JobInput> {
  const title = input.title.trim()
  if (!title) return { ok: false, errors: { title: t.jobs.errors.titleRequired } }
  return {
    ok: true,
    values: { title, location: trimToNull(input.location), description: trimToNull(input.description) },
  }
}
