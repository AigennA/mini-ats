// Gemensamt för admin-funktioner: service role-klient och kontroll av att anroparen är admin.

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { json } from './http.ts'

export function serviceClient(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })
}

/** Returnerar anroparens id om den är admin, annars ett färdigt felsvar. */
export async function requireAdmin(
  admin: SupabaseClient,
  req: Request,
  forbiddenMessage: string,
): Promise<{ userId: string } | Response> {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return json(401, { error: 'Inte inloggad' })

  const { data: caller, error: callerError } = await admin.auth.getUser(token)
  if (callerError || !caller.user) return json(401, { error: 'Ogiltig session' })

  const { data: profile, error } = await admin
    .from('profiles')
    .select('role')
    .eq('id', caller.user.id)
    .maybeSingle()
  if (error) {
    console.error('Kunde inte läsa anroparens profil', error)
    return json(500, { error: 'Kunde inte kontrollera behörighet' })
  }
  if (profile?.role !== 'admin') return json(403, { error: forbiddenMessage })
  return { userId: caller.user.id }
}
