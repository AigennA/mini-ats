// Skapar admin- eller kundkonton. Bara inloggade admins får anropa den.
// Roll och företag läggs i app_metadata, som bara service role kan skriva,
// och triggern handle_new_user skapar profilen utifrån det.

import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders, json, readJson } from '../_shared/http.ts'
import { requireAdmin, serviceClient } from '../_shared/admin.ts'
import { validateCreateUser, type CompanyChoice } from './validate.ts'

// Returnerar företagets id och om det skapades nu (för städning vid fel).
async function resolveCompany(
  admin: SupabaseClient,
  choice: CompanyChoice,
): Promise<{ id: string | null; created: boolean } | Response> {
  if (!choice) return { id: null, created: false }

  if (choice.kind === 'existing') {
    const { data, error } = await admin.from('companies').select('id').eq('id', choice.id).maybeSingle()
    if (error) {
      console.error('Kunde inte läsa företaget', error)
      return json(500, { error: 'Kunde inte kontrollera företaget' })
    }
    if (!data) return json(400, { error: 'Företaget finns inte' })
    return { id: data.id, created: false }
  }

  const { data, error } = await admin.from('companies').insert({ name: choice.name }).select('id').single()
  if (error) {
    console.error('Kunde inte skapa företaget', error)
    return json(500, { error: 'Kunde inte skapa företaget' })
  }
  return { id: data.id, created: true }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json(405, { error: 'Endast POST' })

  const admin = serviceClient()
  const caller = await requireAdmin(admin, req, 'Bara admin får skapa konton')
  if (caller instanceof Response) return caller

  const body = await readJson(req)
  if (body instanceof Response) return body

  const validation = validateCreateUser(body)
  if (!validation.ok) return json(400, { error: validation.error })
  const input = validation.value

  const company = await resolveCompany(admin, input.company)
  if (company instanceof Response) return company

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    app_metadata: { role: input.role, company_id: company.id },
    user_metadata: { full_name: input.full_name },
  })

  if (createError || !created.user) {
    console.error('Kunde inte skapa användaren', createError)
    // Städa bort ett företag vi just skapat, så att ett misslyckat försök inte lämnar skräp.
    if (company.created) await admin.from('companies').delete().eq('id', company.id)
    const taken = createError?.message?.toLowerCase().includes('already')
    return json(taken ? 409 : 500, {
      error: taken ? 'Det finns redan ett konto med den e-postadressen' : 'Kunde inte skapa kontot',
    })
  }

  // Kontrollera att triggern verkligen skapade profilen. Utan den kan kontot inte användas,
  // och det felet ska synas direkt för admin i stället för att upptäckas av kunden.
  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('id')
    .eq('id', created.user.id)
    .maybeSingle()
  if (profileError || !profile) {
    console.error('Profilen skapades inte', { user: created.user.id, profileError })
    await admin.auth.admin.deleteUser(created.user.id)
    if (company.created) await admin.from('companies').delete().eq('id', company.id)
    return json(500, { error: 'Kontot kunde inte aktiveras. Inget har sparats, försök igen.' })
  }

  return json(201, { id: created.user.id, email: input.email, role: input.role, company_id: company.id })
})
