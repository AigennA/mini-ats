import { UUID_PATTERN, asString, isValidPassword, passwordError } from '../_shared/validation.ts'

export type SetPasswordRequest = { user_id: string; password: string }
export type ValidationResult = { ok: true; value: SetPasswordRequest } | { ok: false; error: string }

export function validateSetPassword(body: unknown): ValidationResult {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Ogiltig förfrågan' }
  const input = body as Record<string, unknown>

  const user_id = asString(input.user_id)?.trim()
  if (!user_id || !UUID_PATTERN.test(user_id)) return { ok: false, error: 'Ogiltig användare' }

  if (!isValidPassword(input.password)) return { ok: false, error: passwordError }

  return { ok: true, value: { user_id, password: input.password } }
}
