import { describeActivity } from './activity'
import { stageLabel } from './stages'
import type { Activity, Application, Candidate } from '@/lib/types'

// GDPR-stöd: lagringsminimering (art. 5) och rätt till tillgång/dataportabilitet (art. 15, 20).

type WithActivity = { created_at: string; applications: { updated_at: string }[] }

/** Senaste gången något hände med kandidaten (skapad eller ändrad ansökan). */
export function lastActivityAt(candidate: WithActivity): string {
  return [candidate.created_at, ...candidate.applications.map((a) => a.updated_at)].reduce((latest, d) =>
    d > latest ? d : latest,
  )
}

export function isRetentionDue(lastActivity: string, now: Date, months: number): boolean {
  const limit = new Date(now)
  limit.setMonth(limit.getMonth() - months)
  return new Date(lastActivity) < limit
}

export type CandidateExport = {
  exported_at: string
  candidate: Pick<Candidate, 'full_name' | 'email' | 'phone' | 'linkedin_url' | 'notes' | 'created_at'>
  applications: { job: string; stage: string; created_at: string; updated_at: string }[]
  history: { at: string; by: string | null; event: string }[]
}

/**
 * Allt som sparats om en kandidat, läsbart för kandidaten själv. Interna id:n och företags-id
 * tas inte med: de säger inget om personen och avslöjar systemets uppbyggnad.
 */
export function buildCandidateExport(input: {
  candidate: Candidate
  applications: Application[]
  activities: Activity[]
  jobTitles: ReadonlyMap<string, string>
  exportedAt: Date
}): CandidateExport {
  const { candidate: c, applications, activities, jobTitles, exportedAt } = input
  return {
    exported_at: exportedAt.toISOString(),
    candidate: {
      full_name: c.full_name,
      email: c.email,
      phone: c.phone,
      linkedin_url: c.linkedin_url,
      notes: c.notes,
      created_at: c.created_at,
    },
    applications: applications.map((a) => ({
      job: jobTitles.get(a.job_id) ?? a.job_id,
      stage: stageLabel(a.stage),
      created_at: a.created_at,
      updated_at: a.updated_at,
    })),
    history: activities.map((a) => ({ at: a.created_at, by: a.actor_name, event: describeActivity(a, jobTitles) })),
  }
}

/** Filnamn utan specialtecken, t.ex. kandidat-asa-oberg-2026-11-26.json */
export function exportFileName(fullName: string, date: Date): string {
  const slug = fullName
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `kandidat-${slug || 'okand'}-${date.toISOString().slice(0, 10)}.json`
}
