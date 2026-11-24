// Låter en admin sätta ett nytt tillfälligt lösenord för en användare,
// t.ex. när någon glömt sitt eller fått fel lösenord vid skapandet.
// Alla användarens sessioner avslutas, så att den som redan var inloggad stängs ute.

import { corsHeaders, json, readJson } from '../_shared/http.ts'
import { requireAdmin, serviceClient } from '../_shared/admin.ts'
import { validateSetPassword } from './validate.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json(405, { error: 'Endast POST' })

  const admin = serviceClient()
  const caller = await requireAdmin(admin, req, 'Bara admin får byta lösenord')
  if (caller instanceof Response) return caller

  const body = await readJson(req)
  if (body instanceof Response) return body

  const validation = validateSetPassword(body)
  if (!validation.ok) return json(400, { error: validation.error })
  const { user_id, password } = validation.value

  const { error } = await admin.auth.admin.updateUserById(user_id, { password })
  if (error) {
    console.error('Kunde inte byta lösenord', error)
    if (error.status === 404) return json(404, { error: 'Användaren finns inte' })
    // Supabase Auth avvisar t.ex. svaga lösenord med 4xx; säg det i stället för ett allmänt fel.
    if (error.status && error.status >= 400 && error.status < 500) {
      return json(400, { error: 'Lösenordet godtogs inte. Välj ett annat, gärna längre lösenord.' })
    }
    return json(500, { error: 'Kunde inte byta lösenordet' })
  }

  const { error: revokeError } = await admin.rpc('revoke_user_sessions', { target: user_id })
  if (revokeError) {
    console.error('Kunde inte logga ut användarens sessioner', revokeError)
    return json(500, { error: 'Lösenordet är bytt, men användaren kunde inte loggas ut. Försök igen.' })
  }

  console.log('Lösenord bytt', { by: caller.userId, target: user_id })
  return json(200, { ok: true })
})
