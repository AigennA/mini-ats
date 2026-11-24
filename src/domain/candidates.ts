import { t } from '@/i18n/sv'
import { EMAIL_PATTERN, normalizeHttpUrl, trimToNull, type Validation } from './validation'

export type CandidateFilter = { query: string; jobId: string | null }

type Filterable = { full_name: string; applications: { job_id: string }[] }

export function filterCandidates<T extends Filterable>(candidates: T[], { query, jobId }: CandidateFilter): T[] {
  const needle = query.trim().toLocaleLowerCase('sv')
  return candidates.filter(
    (c) =>
      (!needle || c.full_name.toLocaleLowerCase('sv').includes(needle)) &&
      (!jobId || c.applications.some((a) => a.job_id === jobId)),
  )
}

export type CandidateInput = {
  full_name: string
  email: string
  phone: string
  linkedin_url: string
  notes: string
}

export type CandidateValues = {
  full_name: string
  email: string | null
  phone: string | null
  linkedin_url: string | null
  notes: string | null
}

export function validateCandidate(input: CandidateInput): Validation<CandidateValues, keyof CandidateInput> {
  const errors: Partial<Record<keyof CandidateInput, string>> = {}

  const full_name = input.full_name.trim()
  if (!full_name) errors.full_name = t.candidates.errors.nameRequired

  const email = trimToNull(input.email)?.toLowerCase() ?? null
  if (email && !EMAIL_PATTERN.test(email)) errors.email = t.candidates.errors.emailInvalid

  const linkedin_url = normalizeHttpUrl(input.linkedin_url)
  if (linkedin_url === undefined) errors.linkedin_url = t.candidates.errors.urlInvalid

  if (Object.keys(errors).length > 0) return { ok: false, errors }

  return {
    ok: true,
    values: {
      full_name,
      email,
      phone: trimToNull(input.phone),
      linkedin_url: linkedin_url ?? null,
      notes: trimToNull(input.notes),
    },
  }
}
