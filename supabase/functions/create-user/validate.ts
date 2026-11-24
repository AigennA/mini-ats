// Ren validering av anropet till create-user. Inga Deno- eller Supabase-beroenden,
// så att den kan testas med Vitest.

import { EMAIL_PATTERN, UUID_PATTERN, asString, isValidPassword, passwordError } from '../_shared/validation.ts'

export { MIN_PASSWORD_LENGTH } from '../_shared/validation.ts'

export const ROLES = ['admin', 'customer'] as const
export type Role = (typeof ROLES)[number]

export type CompanyChoice = { kind: 'existing'; id: string } | { kind: 'new'; name: string } | null

export type CreateUserRequest = {
  email: string
  password: string
  full_name: string | null
  role: Role
  company: CompanyChoice
}

export type ValidationResult = { ok: true; value: CreateUserRequest } | { ok: false; error: string }

const fail = (error: string): ValidationResult => ({ ok: false, error })

export function validateCreateUser(body: unknown): ValidationResult {
  if (!body || typeof body !== 'object') return fail('Ogiltig förfrågan')
  const input = body as Record<string, unknown>

  const email = asString(input.email)?.trim().toLowerCase()
  if (!email || !EMAIL_PATTERN.test(email)) return fail('Ogiltig e-post')

  if (!isValidPassword(input.password)) return fail(passwordError)
  const password = input.password

  const role = asString(input.role)
  if (!ROLES.includes(role as Role)) return fail('Ogiltig roll')

  const full_name = asString(input.full_name)?.trim() || null

  if (role === 'admin') {
    return { ok: true, value: { email, password, full_name, role: 'admin', company: null } }
  }

  const companyId = asString(input.company_id)?.trim()
  const companyName = asString(input.company_name)?.trim()
  let company: CompanyChoice
  if (companyId) {
    if (!UUID_PATTERN.test(companyId)) return fail('Ogiltigt företag')
    company = { kind: 'existing', id: companyId }
  } else if (companyName) {
    company = { kind: 'new', name: companyName }
  } else {
    return fail('Kundkonton behöver ett företag')
  }

  return { ok: true, value: { email, password, full_name, role: 'customer', company } }
}
