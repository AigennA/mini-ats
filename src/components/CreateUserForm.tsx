import { useState, type FormEvent } from 'react'
import { t } from '@/i18n/sv'
import { MIN_PASSWORD_LENGTH } from '@/config'
import { RepositoryError, type CreateUserInput } from '@/data/repositories'
import type { Company } from '@/lib/types'
import PasswordInput from './PasswordInput'
import { Button, ErrorText, Field, StatusMessage, controlClass } from './ui'

const a = t.admin
const c = a.create

// Tre tydliga fall i stället för ett formulär där fält dyker upp och försvinner beroende på roll.
const KINDS = ['customer', 'user', 'admin'] as const
type Kind = (typeof KINDS)[number]

const EMPTY = { companyName: '', fullName: '', email: '', password: '' }

export default function CreateUserForm({
  companies,
  onSubmit,
  initialCompanyId,
}: {
  companies: Company[]
  onSubmit: (input: CreateUserInput) => Promise<void>
  /** Öppnar formuläret som "Ny användare" hos den här kunden (t.ex. från ett kundkort). */
  initialCompanyId?: string
}) {
  const [kind, setKind] = useState<Kind>(initialCompanyId ? 'user' : 'customer')
  const [companyId, setCompanyId] = useState(initialCompanyId ?? companies[0]?.id ?? '')
  const [fields, setFields] = useState(EMPTY)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState<string | null>(null)

  const set = (key: keyof typeof EMPTY) => (e: { target: { value: string } }) =>
    setFields((prev) => ({ ...prev, [key]: e.target.value }))

  const person = { full_name: fields.fullName, email: fields.email, password: fields.password }
  const inputFor = (k: Kind): CreateUserInput => {
    if (k === 'customer') return { role: 'customer', company_name: fields.companyName, ...person }
    if (k === 'user') return { role: 'customer', company_id: companyId, ...person }
    return { role: 'admin', ...person }
  }
  const successFor = (k: Kind) => {
    if (k === 'customer') return c.created.customer(fields.companyName, fields.email)
    if (k === 'user') return c.created.user(fields.email)
    return c.created.admin(fields.email)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setSuccess('')
    setError(null)
    try {
      await onSubmit(inputFor(kind))
      setSuccess(successFor(kind))
      setFields(EMPTY)
    } catch (err) {
      // Edge Functionens meddelanden är redan skrivna för användaren.
      setError(err instanceof RepositoryError && err.message ? err.message : t.app.genericError)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{c.question}</legend>
        <div role="radiogroup" aria-label={c.question} className="grid gap-2">
          {KINDS.map((k) => (
            <label
              key={k}
              className={`flex items-start gap-3 rounded-xl border p-3 transition ${
                kind === k ? 'border-primary bg-subtle ring-1 ring-primary' : 'border-line hover:bg-subtle'
              }`}
            >
              <input
                type="radio"
                name="kind"
                value={k}
                checked={kind === k}
                onChange={() => {
                  setKind(k)
                  setSuccess('')
                  setError(null)
                }}
                className="mt-1"
              />
              <span>
                <span className="block font-semibold">{c.kinds[k].title}</span>
                <span className="block text-xs text-fg-muted">{c.kinds[k].description}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {kind === 'customer' && (
        <Field label={a.companyName}>
          {(p) => (
            <input {...p} required value={fields.companyName} onChange={set('companyName')} className={controlClass} />
          )}
        </Field>
      )}

      {kind === 'user' && (
        <Field label={c.company}>
          {(p) => (
            <select
              {...p}
              required
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className={controlClass}
            >
              {companies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>
          )}
        </Field>
      )}

      {kind === 'admin' && <p className="rounded-lg border border-line bg-subtle px-3 py-2 text-sm">{c.adminNote}</p>}

      <fieldset className="space-y-4">
        {kind === 'customer' && <legend className="mb-2 text-sm font-semibold">{c.contactPerson}</legend>}
        <Field label={a.name}>
          {(p) => (
            <input
              {...p}
              required
              autoComplete="off"
              value={fields.fullName}
              onChange={set('fullName')}
              className={controlClass}
            />
          )}
        </Field>
        <Field label={a.email}>
          {(p) => (
            <input
              {...p}
              type="email"
              required
              autoComplete="off"
              value={fields.email}
              onChange={set('email')}
              className={controlClass}
            />
          )}
        </Field>
        <Field label={a.tempPassword} hint={a.tempPasswordHint(MIN_PASSWORD_LENGTH)}>
          {(p) => (
            <PasswordInput
              controlProps={p}
              required
              minLength={MIN_PASSWORD_LENGTH}
              autoComplete="new-password"
              value={fields.password}
              onChange={set('password')}
            />
          )}
        </Field>
      </fieldset>

      <StatusMessage>{success}</StatusMessage>
      <ErrorText>{error}</ErrorText>

      <Button type="submit" variant="primary" disabled={submitting} className="w-full">
        {submitting ? a.creating : c.submit[kind]}
      </Button>
    </form>
  )
}
