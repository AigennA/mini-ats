import { STAGES } from './stages'
import type { JobStatus, Role, Stage } from '@/lib/types'

// Sammanställningar för översiktssidorna (jobb och administration).

export type StageCounts = Record<Stage, number>

const ACTIVE_STAGES: Stage[] = ['new', 'contacted', 'interview', 'offer']
const MS_PER_DAY = 24 * 60 * 60 * 1000

export const emptyStageCounts = (): StageCounts => Object.fromEntries(STAGES.map((s) => [s, 0])) as StageCounts

export function countStages(stages: Stage[]): StageCounts {
  const counts = emptyStageCounts()
  for (const stage of stages) counts[stage]++
  return counts
}

const total = (counts: StageCounts) => STAGES.reduce((sum, s) => sum + counts[s], 0)

export function jobsSummary(jobs: { status: JobStatus; stageCounts: StageCounts }[]) {
  return {
    openJobs: jobs.filter((j) => j.status === 'open').length,
    inProcess: jobs.reduce((sum, j) => sum + ACTIVE_STAGES.reduce((s, stage) => s + j.stageCounts[stage], 0), 0),
    hired: jobs.reduce((sum, j) => sum + j.stageCounts.hired, 0),
  }
}

export type PipelineSegment = { stage: Stage; count: number; percent: number }

export function pipelineSegments(counts: StageCounts): PipelineSegment[] {
  const sum = total(counts)
  if (sum === 0) return []
  return STAGES.filter((s) => counts[s] > 0).map((stage) => ({
    stage,
    count: counts[stage],
    percent: (counts[stage] / sum) * 100,
  }))
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

/** Kalenderdagar sedan datumet i lokal tid, aldrig negativt. Avrundning tål sommartid. */
export const daysSince = (iso: string, now: Date) =>
  Math.max(0, Math.round((startOfDay(now) - startOfDay(new Date(iso))) / MS_PER_DAY))

export type RoleFilter = Role | 'all'

type Searchable = { full_name: string | null; email: string | null; role: Role }

export function filterUsers<T extends Searchable>(
  users: T[],
  { query, role }: { query: string; role: RoleFilter },
): T[] {
  const needle = query.trim().toLocaleLowerCase('sv')
  return users.filter(
    (u) =>
      (role === 'all' || u.role === role) &&
      (!needle || [u.full_name, u.email].some((v) => v?.toLocaleLowerCase('sv').includes(needle))),
  )
}

export function filterCompanies<T extends { name: string }>(companies: T[], query: string): T[] {
  const needle = query.trim().toLocaleLowerCase('sv')
  return needle ? companies.filter((c) => c.name.toLocaleLowerCase('sv').includes(needle)) : companies
}
