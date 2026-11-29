// Läser ut kandidatens uppgifter ur ett CV (spec 002). Bara inloggade med en profil; inget
// sparas. Anroparen identifieras med sin JWT, som i de andra funktionerna.

import Anthropic from 'npm:@anthropic-ai/sdk'
import { corsHeaders, json, readJson } from '../_shared/http.ts'
import { serviceClient } from '../_shared/admin.ts'
import { EXTRACTION_SCHEMA, SYSTEM_PROMPT, USER_TEXT } from './prompt.ts'
import { parseCv } from './parse.ts'

const MODEL = 'claude-opus-5-5'
const MAX_TOKENS = 4_000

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
    .select('id')
    .eq('id', auth.user.id)
    .maybeSingle()
  if (profileError) {
    console.error('Kunde inte läsa anroparens profil', profileError)
    return json(500, { error: 'Kunde inte kontrollera behörighet' })
  }
  if (!profile) return json(403, { error: 'Kontot har ingen åtkomst' })

  const body = await readJson(req)
  if (body instanceof Response) return body

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY')
  const claude = apiKey ? new Anthropic({ apiKey }) : null

  const result = await parseCv(body, {
    apiKeyConfigured: Boolean(claude),
    // Enkel utläsning: låg effort räcker. fallbacks: "default" kör om på en annan modell om Opus avböjer.
    askClaude: async (pdfBase64) => {
      const response = await claude!.beta.messages.create({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        thinking: { type: 'adaptive' },
        output_config: { effort: 'low', format: { type: 'json_schema', schema: EXTRACTION_SCHEMA } },
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: pdfBase64 } },
              { type: 'text', text: USER_TEXT },
            ],
          },
        ],
      } as Parameters<typeof claude.beta.messages.create>[0])
      const text = response.content.flatMap((block) => (block.type === 'text' ? [block.text] : [])).join('')
      return { stopReason: response.stop_reason, text }
    },
  }).catch((error) => {
    console.error('Utläsningen av CV:t misslyckades', error)
    return { status: 500, body: { error: 'Något gick fel. Försök igen.' } }
  })

  return json(result.status, result.body)
})
