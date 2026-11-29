// Kontroll och tvätt av uppgifterna som Claude läste ut. Hellre ett tomt fält än ett felaktigt:
// rekryteraren ser och rättar formuläret innan något sparas (spec 002, D3).

import { EMAIL_PATTERN } from '../_shared/validation.ts'

export type Extraction = { full_name: string; email: string; phone: string; linkedin_url: string; summary: string }
export type ExtractionResult = { ok: true; value: Extraction } | { ok: false }

const MAX = { name: 120, email: 200, phone: 30, url: 200, summary: 500 } as const
const LINKEDIN = /^(https?:\/\/)?(www\.)?linkedin\.com\/in\/[\w-]+\/?$/i
const PHONE = /^\+?[\d\s()-]{6,}$/

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '')

export function parseExtraction(raw: string): ExtractionResult {
  let data: Record<string, unknown>
  try {
    data = JSON.parse(raw)
  } catch {
    return { ok: false }
  }
  if (!data || typeof data !== 'object') return { ok: false }

  const full_name = text(data.full_name, MAX.name)
  if (!full_name) return { ok: false }

  const email = text(data.email, MAX.email).toLowerCase()
  const phone = text(data.phone, MAX.phone)
  const url = text(data.linkedin_url, MAX.url)

  return {
    ok: true,
    value: {
      full_name,
      email: EMAIL_PATTERN.test(email) ? email : '',
      phone: PHONE.test(phone) ? phone : '',
      linkedin_url: LINKEDIN.test(url) ? (/^https?:\/\//i.test(url) ? url : `https://${url}`) : '',
      summary: text(data.summary, MAX.summary),
    },
  }
}
