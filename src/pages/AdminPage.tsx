import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { createUser } from '@/lib/functions'
import { useCompany } from '@/lib/company'
import { ROLE_LABELS, type Company, type ProfileWithCompany, type Role } from '@/lib/types'

const inputClass =
  'w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900'

export default function AdminPage() {
  const [companies, setCompanies] = useState<Company[]>([])
  const [users, setUsers] = useState<ProfileWithCompany[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)
  const { actAs } = useCompany()
  const navigate = useNavigate()

  const load = useCallback(async () => {
    const [c, u] = await Promise.all([
      supabase.from('companies').select('id, name, created_at').order('name'),
      supabase
        .from('profiles')
        .select('id, role, company_id, full_name, email, created_at, company:companies(id, name)')
        .order('created_at', { ascending: false }),
    ])
    if (c.error || u.error) {
      setLoadError('Kunde inte hämta kunder och användare.')
      return
    }
    setLoadError(null)
    setCompanies(c.data)
    setUsers(u.data as unknown as ProfileWithCompany[])
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const onActAs = (company: Company) => {
    actAs(company)
    navigate('/')
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <h1 className="text-xl font-semibold">Administration</h1>
      {loadError && <p className="text-sm text-red-600">{loadError}</p>}

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="font-medium">Kunder</h2>
            {companies.length === 0 ? (
              <p className="text-sm text-slate-500">Inga kunder ännu. Skapa ett kundkonto för att komma igång.</p>
            ) : (
              <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                {companies.map((company) => (
                  <li key={company.id} className="flex items-center justify-between px-4 py-3 text-sm">
                    <span>{company.name}</span>
                    <button
                      onClick={() => onActAs(company)}
                      className="rounded-md border border-slate-300 px-3 py-1 hover:bg-slate-50"
                    >
                      Agera som kund
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-medium">Användare</h2>
            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="px-4 py-2 font-medium">Namn</th>
                    <th className="px-4 py-2 font-medium">E-post</th>
                    <th className="px-4 py-2 font-medium">Roll</th>
                    <th className="px-4 py-2 font-medium">Kund</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td className="px-4 py-2">{user.full_name ?? '–'}</td>
                      <td className="px-4 py-2">{user.email}</td>
                      <td className="px-4 py-2">{ROLE_LABELS[user.role]}</td>
                      <td className="px-4 py-2">{user.company?.name ?? '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <CreateUserForm companies={companies} onCreated={load} />
      </div>
    </div>
  )
}

function CreateUserForm({ companies, onCreated }: { companies: Company[]; onCreated: () => void }) {
  const [role, setRole] = useState<Role>('customer')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [companyId, setCompanyId] = useState('')
  const [newCompanyName, setNewCompanyName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  const isNewCompany = companyId === ''

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setMessage(null)
    try {
      await createUser({
        email,
        password,
        full_name: fullName,
        role,
        ...(role === 'customer'
          ? isNewCompany
            ? { company_name: newCompanyName }
            : { company_id: companyId }
          : {}),
      })
      setMessage({ kind: 'ok', text: `Kontot för ${email} är skapat.` })
      setFullName('')
      setEmail('')
      setPassword('')
      setNewCompanyName('')
      onCreated()
    } catch (err) {
      setMessage({ kind: 'error', text: err instanceof Error ? err.message : 'Något gick fel.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="h-fit space-y-4 rounded-lg border border-slate-200 bg-white p-5"
    >
      <h2 className="font-medium">Skapa konto</h2>

      <fieldset className="flex gap-4 text-sm">
        {(['customer', 'admin'] as const).map((r) => (
          <label key={r} className="flex items-center gap-2">
            <input type="radio" name="role" checked={role === r} onChange={() => setRole(r)} />
            {ROLE_LABELS[r]}
          </label>
        ))}
      </fieldset>

      {role === 'customer' && (
        <label className="block space-y-1">
          <span className="text-sm font-medium">Kund</span>
          <select value={companyId} onChange={(e) => setCompanyId(e.target.value)} className={inputClass}>
            <option value="">+ Ny kund</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      )}

      {role === 'customer' && isNewCompany && (
        <label className="block space-y-1">
          <span className="text-sm font-medium">Företagsnamn</span>
          <input
            required
            value={newCompanyName}
            onChange={(e) => setNewCompanyName(e.target.value)}
            className={inputClass}
          />
        </label>
      )}

      <label className="block space-y-1">
        <span className="text-sm font-medium">Namn</span>
        <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClass} />
      </label>

      <label className="block space-y-1">
        <span className="text-sm font-medium">E-post</span>
        <input
          type="email"
          required
          autoComplete="off"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
        />
      </label>

      <label className="block space-y-1">
        <span className="text-sm font-medium">Tillfälligt lösenord</span>
        <div className="flex gap-2">
          <input
            type={showPassword ? 'text' : 'password'}
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="shrink-0 rounded-md border border-slate-300 px-3 text-sm hover:bg-slate-50"
          >
            {showPassword ? 'Dölj' : 'Visa'}
          </button>
        </div>
        <span className="text-xs text-slate-500">Minst 8 tecken. Skicka det till användaren på säkert sätt.</span>
      </label>

      {message && (
        <p className={`text-sm ${message.kind === 'ok' ? 'text-green-700' : 'text-red-600'}`}>{message.text}</p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-md bg-slate-900 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
      >
        {submitting ? 'Skapar…' : 'Skapa konto'}
      </button>
    </form>
  )
}
