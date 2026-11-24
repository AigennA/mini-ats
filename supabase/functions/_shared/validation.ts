// Gemensamma valideringsregler för Edge Functions och frontend (en källa för båda).
// Inga Deno- eller Supabase-beroenden, så att filen kan importeras överallt och testas med Vitest.

export const MIN_PASSWORD_LENGTH = 8
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const asString = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined)

export const isValidPassword = (value: unknown): value is string =>
  typeof value === 'string' && value.length >= MIN_PASSWORD_LENGTH

export const passwordError = `Lösenordet måste vara minst ${MIN_PASSWORD_LENGTH} tecken`
