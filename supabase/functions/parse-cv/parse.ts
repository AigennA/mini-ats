// Läser ut kandidatens uppgifter ur ett CV, utan Supabase och Anthropic: Claude kommer in som
// beroende. Inget sparas här; rekryteraren kontrollerar och sparar i formuläret (spec 002, D4).

import { fromBase64, isPdf } from '../_shared/pdf.ts'
import { parseExtraction } from './result.ts'

/** Samma gräns som CV-bucketen (5 MB). */
export const MAX_PDF_BYTES = 5 * 1024 * 1024

export const MESSAGES = {
  invalid: 'Ogiltig fil.',
  notEnabled: 'AI-funktionerna är inte aktiverade.',
  tooLarge: 'CV:t får vara högst 5 MB.',
  notPdf: 'Filen är inte en giltig PDF.',
  refused: 'AI:n kunde inte läsa det här CV:t.',
  noName: 'Hittade inget namn i CV:t. Fyll i uppgifterna själv.',
  unavailable: 'AI-tjänsten svarar inte just nu. Försök igen om en stund.',
} as const

export type ClaudeAnswer = { stopReason: string | null; text: string }
export type ParseDeps = { apiKeyConfigured: boolean; askClaude(pdfBase64: string): Promise<ClaudeAnswer> }
export type ParseResponse = { status: number; body: Record<string, unknown> }

const fail = (status: number, error: string, code?: string): ParseResponse => ({
  status,
  body: code ? { error, code } : { error },
})

export async function parseCv(input: unknown, deps: ParseDeps): Promise<ParseResponse> {
  if (!deps.apiKeyConfigured) return fail(503, MESSAGES.notEnabled, 'not_enabled')

  const base64 = (input as { pdf_base64?: unknown } | null)?.pdf_base64
  if (typeof base64 !== 'string' || base64.length === 0) return fail(400, MESSAGES.invalid)
  // Kontrollera storleken innan avkodning, så att en jättefil inte läses in i minnet.
  if ((base64.length * 3) / 4 > MAX_PDF_BYTES + 3) return fail(413, MESSAGES.tooLarge)
  const bytes = fromBase64(base64)
  if (!bytes) return fail(400, MESSAGES.invalid)
  if (bytes.length > MAX_PDF_BYTES) return fail(413, MESSAGES.tooLarge)
  if (!isPdf(bytes)) return fail(422, MESSAGES.notPdf)

  let answer: ClaudeAnswer
  try {
    answer = await deps.askClaude(base64)
  } catch (error) {
    console.error('Anrop till Claude misslyckades', error)
    return fail(502, MESSAGES.unavailable)
  }
  if (answer.stopReason === 'refusal') return fail(422, MESSAGES.refused)
  if (answer.stopReason !== 'end_turn') return fail(502, MESSAGES.unavailable)

  const parsed = parseExtraction(answer.text)
  if (!parsed.ok) return fail(422, MESSAGES.noName)
  return { status: 200, body: parsed.value }
}
