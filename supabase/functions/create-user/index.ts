// Skapar admin- eller kundkonton. Bara inloggade admins får anropa den.
// Roll och företag läggs i app_metadata, som bara service role kan skriva,
// och triggern handle_new_user skapar profilen utifrån det.

import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type Body = {
  email?: string
  password?: string
  full_name?: string
  role?: 'admin' | 'customer'
  company_id?: string
  company_name?: string
}

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json(405, { error: 'Endast POST' })

  const url = Deno.env.get('SUPABASE_URL')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } })

  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return json(401, { error: 'Inte inloggad' })

  const { data: caller, error: callerError } = await admin.auth.getUser(token)
  if (callerError || !caller.user) return json(401, { error: 'Ogiltig session' })

  const { data: callerProfile, error: profileError } = await admin
    .from('profiles')
    .select('role')
    .eq('id', caller.user.id)
    .maybeSingle()
  if (profileError) {
    console.error('Kunde inte läsa anroparens profil', profileError)
    return json(500, { error: 'Kunde inte kontrollera behörighet' })
  }
  if (callerProfile?.role !== 'admin') return json(403, { error: 'Bara admin får skapa konton' })

  let body: Body
  try {
    body = await req.json()
  } catch {
    return json(400, { error: 'Ogiltig JSON' })
  }

  const email = body.email?.trim().toLowerCase()
  const password = body.password ?? ''
  const fullName = body.full_name?.trim() || null
  const role = body.role

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { error: 'Ogiltig e-post' })
  if (password.length < 8) return json(400, { error: 'Lösenordet måste vara minst 8 tecken' })
  if (role !== 'admin' && role !== 'customer') return json(400, { error: 'Ogiltig roll' })

  let companyId: string | null = null
  let createdCompanyId: string | null = null

  if (role === 'customer') {
    if (body.company_id) {
      const { data: company } = await admin
        .from('companies')
        .select('id')
        .eq('id', body.company_id)
        .maybeSingle()
      if (!company) return json(400, { error: 'Företaget finns inte' })
      companyId = company.id
    } else if (body.company_name?.trim()) {
      const { data: company, error } = await admin
        .from('companies')
        .insert({ name: body.company_name.trim() })
        .select('id')
        .single()
      if (error) {
        console.error('Kunde inte skapa företaget', error)
        return json(500, { error: 'Kunde inte skapa företaget' })
      }
      companyId = company.id
      createdCompanyId = company.id
    } else {
      return json(400, { error: 'Kundkonton behöver ett företag' })
    }
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { role, company_id: companyId },
    user_metadata: { full_name: fullName },
  })

  if (createError || !created.user) {
    // Städa bort ett företag vi just skapat, så att ett misslyckat försök inte lämnar skräp.
    if (createdCompanyId) await admin.from('companies').delete().eq('id', createdCompanyId)
    if (createError) console.error('Kunde inte skapa användaren', createError)
    const taken = createError?.message?.toLowerCase().includes('already')
    return json(taken ? 409 : 500, {
      error: taken ? 'Det finns redan ett konto med den e-postadressen' : 'Kunde inte skapa kontot',
    })
  }

  return json(201, { id: created.user.id, email, role, company_id: companyId })
})
