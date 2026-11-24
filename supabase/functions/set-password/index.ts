// Låter en admin sätta ett nytt tillfälligt lösenord för en användare,
// t.ex. när någon glömt sitt eller fått fel lösenord vid skapandet.

import { corsHeaders, json, readJson } from '../_shared/http.ts'
import { requireAdmin, serviceClient } from '../_shared/admin.ts'
import { validateSetPassword } from './validate.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json(405, { error: 'Endast POST' })

  const admin = serviceClient()
  const caller = await requireAdmin(admin, req)
  if (caller instanceof Response) return caller

  const body = await readJson(req)
  if (body instanceof Response) return body

  const validation = validateSetPassword(body)
  if (!validation.ok) return json(400, { error: validation.error })
  const { user_id, password } = validation.value

  const { error } = await admin.auth.admin.updateUserById(user_id, { password })
  if (error) {
    console.error('Kunde inte byta lösenord', error)
    const notFound = error.status === 404
    return json(notFound ? 404 : 500, { error: notFound ? 'Användaren finns inte' : 'Kunde inte byta lösenordet' })
  }

  return json(200, { ok: true })
})
