// Själva bedömningen, utan Supabase och Anthropic: allt som pratar med omvärlden kommer in
// som beroenden. index.ts kopplar ihop det med riktiga klienter, testerna med fejkade.

import { UUID_PATTERN } from '../_shared/validation.ts'
import { isPdf, toBase64 } from '../_shared/pdf.ts'
import type { JobForScoring } from './prompt.ts'
import { parseScore } from './result.ts'

export const RATE_LIMIT_PER_HOUR = 20
const HOUR_MS = 3_600_000

export const MESSAGES = {
  invalid: 'Ogiltig ansökan.',
  notEnabled: 'AI-bedömning är inte aktiverad.',
  notFound: 'Ansökan finns inte.',
  noCv: 'Kandidaten har inget CV. Ladda upp ett först.',
  noDescription: 'Jobbet saknar beskrivning. Lägg till en så att CV:t kan bedömas mot den.',
  rateLimited: `Gränsen är ${RATE_LIMIT_PER_HOUR} AI-bedömningar per timme. Försök igen senare.`,
  notPdf: 'CV-filen är inte en giltig PDF. Ladda upp den igen.',
  refused: 'AI:n kunde inte bedöma det här CV:t.',
  badAnswer: 'AI:n svarade i fel format. Försök igen.',
  unavailable: 'AI-tjänsten svarar inte just nu. Försök igen om en stund.',
} as const

export type Caller = { role: 'admin' | 'customer'; companyId: string | null }

export type ApplicationForScoring = {
  id: string
  company_id: string
  cv_path: string | null
  job: { title: string; description: string | null; location: string | null }
}

export type ClaudeAnswer = { stopReason: string | null; text: string; model: string }

export type AiSummary = { summary: string; strengths: string[]; gaps: string[]; model: string; scored_at: string }

export type ScoreDeps = {
  apiKeyConfigured: boolean
  caller: Caller
  loadApplication(id: string): Promise<ApplicationForScoring | null>
  countRecentScores(companyId: string, sinceIso: string): Promise<number>
  downloadCv(path: string): Promise<Uint8Array>
  askClaude(job: JobForScoring, pdfBase64: string): Promise<ClaudeAnswer>
  saveScore(applicationId: string, score: number, summary: AiSummary): Promise<void>
  now(): Date
}

export type ScoreResponse = { status: number; body: Record<string, unknown> }

const fail = (status: number, error: string, code?: string): ScoreResponse => ({
  status,
  body: code ? { error, code } : { error },
})

export async function scoreApplication(input: unknown, deps: ScoreDeps): Promise<ScoreResponse> {
  if (!deps.apiKeyConfigured) return fail(503, MESSAGES.notEnabled, 'not_enabled')

  const id = (input as { application_id?: unknown } | null)?.application_id
  if (typeof id !== 'string' || !UUID_PATTERN.test(id)) return fail(400, MESSAGES.invalid)

  // Samma svar för "finns inte" och "inte ditt företag", så att id:n i andra företag inte kan provas fram.
  const application = await deps.loadApplication(id)
  const allowed = application && (deps.caller.role === 'admin' || application.company_id === deps.caller.companyId)
  if (!application || !allowed) return fail(404, MESSAGES.notFound)

  if (!application.cv_path) return fail(409, MESSAGES.noCv)
  const description = application.job.description?.trim()
  if (!description) return fail(409, MESSAGES.noDescription)

  const since = new Date(deps.now().getTime() - HOUR_MS).toISOString()
  if ((await deps.countRecentScores(application.company_id, since)) >= RATE_LIMIT_PER_HOUR) {
    return fail(429, MESSAGES.rateLimited)
  }

  const pdf = await deps.downloadCv(application.cv_path)
  if (!isPdf(pdf)) return fail(422, MESSAGES.notPdf)

  let answer: ClaudeAnswer
  try {
    answer = await deps.askClaude({ ...application.job, description }, toBase64(pdf))
  } catch (error) {
    console.error('Anrop till Claude misslyckades', error)
    return fail(502, MESSAGES.unavailable)
  }
  if (answer.stopReason === 'refusal') return fail(422, MESSAGES.refused)
  if (answer.stopReason !== 'end_turn') return fail(502, MESSAGES.badAnswer)

  const parsed = parseScore(answer.text)
  if (!parsed.ok) return fail(502, MESSAGES.badAnswer)

  const { score, ...rest } = parsed.value
  await deps.saveScore(application.id, score, { ...rest, model: answer.model, scored_at: deps.now().toISOString() })
  return { status: 200, body: { ...parsed.value, model: answer.model } }
}
