// AI-bedömning av ett CV mot jobbannonsen (spec 001). Kopplar ihop scoreApplication med
// Supabase och Claude. Anroparen identifieras med sin JWT och behörigheten kontrolleras i
// scoreApplication (eget företag eller admin) innan något läses med service role.

import Anthropic from 'npm:@anthropic-ai/sdk'
import { corsHeaders, json, readJson } from '../_shared/http.ts'
import { serviceClient } from '../_shared/admin.ts'
import { SCORE_SCHEMA, SYSTEM_PROMPT, buildUserContent } from './prompt.ts'
import { scoreApplication, type ApplicationForScoring, type Caller } from './score.ts'

const MODEL = 'claude-opus-5-5'
const CV_BUCKET = 'cvs'
const MAX_TOKENS = 16_000

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json(405, { error: 'Endast POST' })

  const db = serviceClient()
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return json(401, { error: 'Inte inloggad' })
  const { data: auth, error: authError } = await db.auth.getUser(token)
  if (authError || !auth.user) return json(401, { error: 'Ogiltig session' })

  const { data: profile, error: profileError } = await db
    .from('profiles')
    .select('role, company_id')
    .eq('id', auth.user.id)
    .maybeSingle()
  if (profileError) {
    console.error('Kunde inte läsa anroparens profil', profileError)
    return json(500, { error: 'Kunde inte kontrollera behörighet' })
  }
  if (!profile) return json(403, { error: 'Kontot har ingen åtkomst' })
  const caller: Caller = { role: profile.role, companyId: profile.company_id }

  const body = await readJson(req)
  if (body instanceof Response) return body

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY')
  const claude = apiKey ? new Anthropic({ apiKey }) : null

  const result = await scoreApplication(body, {
    apiKeyConfigured: Boolean(claude),
    caller,
    now: () => new Date(),

    loadApplication: async (id) => {
      const { data, error } = await db
        .from('applications')
        .select('id, company_id, candidate:candidates(cv_path), job:jobs(title, description, location)')
        .eq('id', id)
        .maybeSingle()
      if (error) throw error
      if (!data) return null
      const row = data as unknown as {
        id: string
        company_id: string
        candidate: { cv_path: string | null } | null
        job: ApplicationForScoring['job'] | null
      }
      if (!row.job) return null
      return { id: row.id, company_id: row.company_id, cv_path: row.candidate?.cv_path ?? null, job: row.job }
    },

    countRecentScores: async (companyId, sinceIso) => {
      const { count, error } = await db
        .from('applications')
        .select('id', { count: 'exact', head: true })
        .eq('company_id', companyId)
        .gte('ai_summary->>scored_at', sinceIso)
      if (error) throw error
      return count ?? 0
    },

    downloadCv: async (path) => {
      const { data, error } = await db.storage.from(CV_BUCKET).download(path)
      if (error) throw error
      return new Uint8Array(await data.arrayBuffer())
    },

    // fallbacks: "default" låter servern köra om på en annan modell om Opus 5.5 avböjer.
    askClaude: async (job, pdfBase64) => {
      const response = await claude!.beta.messages.create({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        thinking: { type: 'adaptive' },
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCORE_SCHEMA } },
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: buildUserContent(job, pdfBase64) }],
      } as Parameters<typeof claude.beta.messages.create>[0])
      const text = response.content.flatMap((block) => (block.type === 'text' ? [block.text] : [])).join('')
      return { stopReason: response.stop_reason, text, model: response.model }
    },

    saveScore: async (applicationId, score, summary) => {
      const { error } = await db
        .from('applications')
        .update({ ai_score: score, ai_summary: summary })
        .eq('id', applicationId)
      if (error) throw error
    },
  }).catch((error) => {
    console.error('AI-bedömningen misslyckades', error)
    return { status: 500, body: { error: 'Något gick fel. Försök igen.' } }
  })

  return json(result.status, result.body)
})
