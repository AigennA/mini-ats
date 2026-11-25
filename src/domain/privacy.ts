import { t } from '@/i18n/sv'
import { describeActivity } from './activity'
import { stageLabel } from './stages'
import type { Activity, AiSummary, Application, Candidate } from '@/lib/types'
import { cvDisplayName } from './cv'

// GDPR-stöd: lagringsminimering (art. 5) och rätt till tillgång/dataportabilitet (art. 15, 20).

type WithActivity = { updated_at: string; applications: { updated_at: string }[] }

/** Senaste gången något hände med kandidaten: profilen eller någon ansökan ändrades. */
export function lastActivityAt(candidate: WithActivity): string {
  return [candidate.updated_at, ...candidate.applications.map((a) => a.updated_at)].reduce((latest, d) =>
    d > latest ? d : latest,
  )
}

/** Samma tid `months` månader tidigare; dagen begränsas till månadens sista (31 mars − 1 = 28 feb). */
function monthsBefore(date: Date, months: number): Date {
  const target = new Date(date)
  target.setUTCDate(1)
  target.setUTCMonth(target.getUTCMonth() - months)
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(date.getUTCDate(), lastDay))
  return target
}

export function isRetentionDue(lastActivity: string, now: Date, months: number): boolean {
  return new Date(lastActivity) < monthsBefore(now, months)
}

export type CandidateExport = {
  exported_at: string
  candidate: Pick<
    Candidate,
    'full_name' | 'email' | 'phone' | 'linkedin_url' | 'notes' | 'created_at' | 'updated_at'
  > & {
    /** Filnamnet på uppladdat CV, om det finns. */
    cv_file: string | null
  }
  applications: {
    job: string
    stage: string
    ai_score: number | null
    /** AI-bedömningens motivering, så att kandidaten kan se vad betyget bygger på (art. 15). */
    ai_assessment: AiSummary | null
    created_at: string
    updated_at: string
  }[]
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
      cv_file: c.cv_path ? cvDisplayName(c.cv_path) : null,
      created_at: c.created_at,
      updated_at: c.updated_at,
    },
    applications: applications.map((a) => ({
      job: jobTitles.get(a.job_id) ?? t.panel.unknownJob,
      stage: stageLabel(a.stage),
      ai_score: a.ai_score,
      ai_assessment: a.ai_summary,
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
