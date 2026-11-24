// Små, rena hjälpare för formulärvalidering. Används av flera domänmoduler.

export type Validation<T, K extends string = string> =
  | { ok: true; values: T }
  | { ok: false; errors: Partial<Record<K, string>> }

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const trimToNull = (value: string): string | null => value.trim() || null

// Lägger till https:// när protokoll saknas och godtar bara http/https,
// så att t.ex. javascript:-länkar aldrig sparas.
export function normalizeHttpUrl(value: string): string | null | undefined {
  const trimmed = value.trim()
  if (!trimmed) return null
  // "schema:" räknas bara som protokoll om det inte ser ut som värd:port (www.x.se:443/…).
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^[^/:]+:\d+(\/|$)/.test(trimmed)
  const withProtocol = hasScheme ? trimmed : `https://${trimmed}`
  try {
    const url = new URL(withProtocol)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return undefined
    if (!url.hostname.includes('.')) return undefined
    return url.toString()
  } catch {
    return undefined
  }
}
