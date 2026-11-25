// Kontroll av Claudes svar. Strukturerad output ska redan följa schemat, men inget sparas
// utan att vi själva har kontrollerat det.

export const MAX_POINTS = 4
const MAX_TEXT_LENGTH = 400

export type Score = { score: number; summary: string; strengths: string[]; gaps: string[] }
export type ScoreResult = { ok: true; value: Score } | { ok: false }

const clean = (value: unknown) => (typeof value === 'string' ? value.trim().slice(0, MAX_TEXT_LENGTH) : '')

function points(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null
  return value.map(clean).filter(Boolean).slice(0, MAX_POINTS)
}

export function parseScore(text: string): ScoreResult {
  let data: Record<string, unknown>
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false }
  }
  if (!data || typeof data !== 'object') return { ok: false }

  const { score } = data
  const summary = clean(data.summary)
  const strengths = points(data.strengths)
  const gaps = points(data.gaps)
  if (typeof score !== 'number' || !Number.isInteger(score) || score < 1 || score > 10) return { ok: false }
  if (!summary || !strengths || !gaps) return { ok: false }
  return { ok: true, value: { score, summary, strengths, gaps } }
}
