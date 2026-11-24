// Ren validering av anropet till create-user. Inga Deno- eller Supabase-beroenden,
// så att den kan testas med Vitest.

export const MIN_PASSWORD_LENGTH = 8
export const ROLES = ['admin', 'customer'] as const
export type Role = (typeof ROLES)[number]

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export type CompanyChoice = { kind: 'existing'; id: string } | { kind: 'new'; name: string } | null

export type CreateUserRequest = {
  email: string
  password: string
  full_name: string | null
  role: Role
  company: CompanyChoice
}

export type ValidationResult = { ok: true; value: CreateUserRequest } | { ok: false; error: string }

const str = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined)
const fail = (error: string): ValidationResult => ({ ok: false, error })

export function validateCreateUser(body: unknown): ValidationResult {
  if (!body || typeof body !== 'object') return fail('Ogiltig förfrågan')
  const input = body as Record<string, unknown>

  const email = str(input.email)?.trim().toLowerCase()
  if (!email || !EMAIL_PATTERN.test(email)) return fail('Ogiltig e-post')

  const password = str(input.password)
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    return fail(`Lösenordet måste vara minst ${MIN_PASSWORD_LENGTH} tecken`)
  }

  const role = str(input.role)
  if (!ROLES.includes(role as Role)) return fail('Ogiltig roll')

  const full_name = str(input.full_name)?.trim() || null

  if (role === 'admin') {
    return { ok: true, value: { email, password, full_name, role: 'admin', company: null } }
  }

  const companyId = str(input.company_id)?.trim()
  const companyName = str(input.company_name)?.trim()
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
