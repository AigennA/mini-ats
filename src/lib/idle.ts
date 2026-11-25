import { LAST_ACTIVITY_STORAGE_KEY } from '@/config'

export type IdlePhase = { phase: 'active' } | { phase: 'warning'; secondsLeft: number } | { phase: 'expired' }

/**
 * Var i nedräkningen vi är, räknat från klockan och inte från timers. Då blir det
 * rätt även när datorn har sovit eller fliken har legat i bakgrunden.
 */
export function idlePhase(lastActivity: number, now: number, timeoutMs: number, warningMs: number): IdlePhase {
  const left = lastActivity + timeoutMs - now
  if (left <= 0) return { phase: 'expired' }
  if (left <= warningMs) return { phase: 'warning', secondsLeft: Math.ceil(left / 1_000) }
  return { phase: 'active' }
}

export function readLastActivity(): number | null {
  const value = Number(localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY) ?? Number.NaN)
  return Number.isFinite(value) ? value : null
}

export function writeLastActivity(time: number) {
  localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(time))
}

export function clearLastActivity() {
  localStorage.removeItem(LAST_ACTIVITY_STORAGE_KEY)
}
