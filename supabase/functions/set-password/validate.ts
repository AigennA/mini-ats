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

export type PasswordTarget = { id: string; role: 'admin' | 'customer' }
export type PermissionResult = { ok: true } | { ok: false; status: 403 | 404 }

/**
 * En admin får byta lösenord för kunder och för sig själv, men inte för andra admins:
 * annars kan en admin låsa ute en annan (nytt lösenord loggar också ut överallt).
 */
export function canSetPasswordFor(callerId: string, target: PasswordTarget | null): PermissionResult {
  if (!target) return { ok: false, status: 404 }
  if (target.role === 'admin' && target.id !== callerId) return { ok: false, status: 403 }
  return { ok: true }
}
