import { useState, type FormEvent } from 'react'
import { t } from '@/i18n/sv'
import { MIN_PASSWORD_LENGTH } from '@/config'
import { RepositoryError, type CreateUserInput } from '@/data/repositories'
import type { Company, Role } from '@/lib/types'
import { Button, ErrorText, Field, StatusMessage, controlClass } from './ui'

const a = t.admin
const ROLE_OPTIONS: Role[] = ['customer', 'admin']

const EMPTY = { fullName: '', email: '', password: '', newCompanyName: '' }

export default function CreateUserForm({
  companies,
  onSubmit,
}: {
  companies: Company[]
  onSubmit: (input: CreateUserInput) => Promise<void>
}) {
  const [role, setRole] = useState<Role>('customer')
  const [companyId, setCompanyId] = useState('')
  const [fields, setFields] = useState(EMPTY)
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState<string | null>(null)

  const isNewCompany = companyId === ''
  const set = (key: keyof typeof EMPTY) => (e: { target: { value: string } }) =>
    setFields((prev) => ({ ...prev, [key]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setSuccess('')
    setError(null)
    try {
      await onSubmit({
        email: fields.email,
        password: fields.password,
        full_name: fields.fullName,
        role,
        ...(role === 'customer'
          ? isNewCompany
            ? { company_name: fields.newCompanyName }
            : { company_id: companyId }
          : {}),
      })
      setSuccess(a.created(fields.email))
      setFields(EMPTY)
    } catch (err) {
      // Edge Functionens meddelanden är redan skrivna för användaren.
      setError(err instanceof RepositoryError && err.message ? err.message : t.app.genericError)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit} className="h-fit space-y-4 rounded-lg border border-line bg-surface p-4 sm:p-5">
      <h2 className="font-medium">{a.createTitle}</h2>

      <fieldset className="space-y-1">
        <legend className="text-sm font-medium">{a.role}</legend>
        <div className="flex gap-4 text-sm">
          {ROLE_OPTIONS.map((r) => (
            <label key={r} className="flex min-h-10 items-center gap-2">
              <input type="radio" name="role" checked={role === r} onChange={() => setRole(r)} />
              {t.roles[r]}
            </label>
          ))}
        </div>
      </fieldset>

      {role === 'customer' && (
        <Field label={a.company}>
          {(p) => (
            <select {...p} value={companyId} onChange={(e) => setCompanyId(e.target.value)} className={controlClass}>
              <option value="">{a.newCompany}</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </Field>
      )}

      {role === 'customer' && isNewCompany && (
        <Field label={a.companyName}>
          {(p) => <input {...p} required value={fields.newCompanyName} onChange={set('newCompanyName')} className={controlClass} />}
        </Field>
      )}

      <Field label={a.name}>
        {(p) => <input {...p} required autoComplete="off" value={fields.fullName} onChange={set('fullName')} className={controlClass} />}
      </Field>

      <Field label={a.email}>
        {(p) => (
          <input {...p} type="email" required autoComplete="off" value={fields.email} onChange={set('email')} className={controlClass} />
        )}
      </Field>

      <Field label={a.tempPassword} hint={a.tempPasswordHint(MIN_PASSWORD_LENGTH)}>
        {(p) => (
          <div className="flex gap-2">
            <input
              {...p}
              type={showPassword ? 'text' : 'password'}
              required
              minLength={MIN_PASSWORD_LENGTH}
              autoComplete="new-password"
              value={fields.password}
              onChange={set('password')}
              className={controlClass}
            />
            <Button
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? a.hidePassword : a.showPassword}
              aria-pressed={showPassword}
              className="shrink-0"
            >
              {showPassword ? a.hide : a.show}
            </Button>
          </div>
        )}
      </Field>

      <StatusMessage>{success}</StatusMessage>
      <ErrorText>{error}</ErrorText>

      <Button type="submit" variant="primary" disabled={submitting} className="w-full">
        {submitting ? a.creating : a.create}
      </Button>
    </form>
  )
}
