// Skapar admin- eller kundkonton. Bara inloggade admins får anropa den.
// Roll och företag läggs i app_metadata, som bara service role kan skriva,
// och triggern handle_new_user skapar profilen utifrån det.

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { validateCreateUser, type CompanyChoice } from './validate.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

type Admin = SupabaseClient

async function isAdmin(admin: Admin, token: string): Promise<Response | null> {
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
  if (profile?.role !== 'admin') return json(403, { error: 'Bara admin får skapa konton' })
  return null
}

// Returnerar företagets id och om det skapades nu (för städning vid fel).
async function resolveCompany(
  admin: Admin,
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

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })

  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return json(401, { error: 'Inte inloggad' })

  const denied = await isAdmin(admin, token)
  if (denied) return denied

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return json(400, { error: 'Ogiltig JSON' })
  }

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

  return json(201, { id: created.user.id, email: input.email, role: input.role, company_id: company.id })
})
