import { SIGN_OUT_REASON_STORAGE_KEY } from '@/config'

/** user: man loggade ut själv. idle: automatiskt efter inaktivitet. expired: sessionen tog slut av sig själv. */
const REASONS = ['user', 'idle', 'expired'] as const
export type SignOutReason = (typeof REASONS)[number]

export function readSignOutReason(): SignOutReason | null {
  const value = localStorage.getItem(SIGN_OUT_REASON_STORAGE_KEY)
  return REASONS.find((reason) => reason === value) ?? null
}

export function writeSignOutReason(reason: SignOutReason) {
  localStorage.setItem(SIGN_OUT_REASON_STORAGE_KEY, reason)
}

export function clearSignOutReason() {
  localStorage.removeItem(SIGN_OUT_REASON_STORAGE_KEY)
}
