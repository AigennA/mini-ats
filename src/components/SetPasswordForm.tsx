import { useRef, useState, type FormEvent } from 'react'
import { t } from '@/i18n/sv'
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from '@/config'
import { RepositoryError } from '@/data/repositories'
import PasswordInput from './PasswordInput'
import { Button, ErrorText, Field, StatusMessage } from './ui'

const a = t.admin

export default function SetPasswordForm({
  email,
  onSubmit,
}: {
  email: string
  onSubmit: (password: string) => Promise<void>
}) {
  const [password, setPassword] = useState('')
  const [fieldError, setFieldError] = useState<string>()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess('')
    if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
      setFieldError(a.passwordLength(MIN_PASSWORD_LENGTH, MAX_PASSWORD_LENGTH))
      inputRef.current?.focus()
      return
    }
    setFieldError(undefined)
    setSaving(true)
    try {
      await onSubmit(password)
      setSuccess(a.passwordSet(email))
      setPassword('')
    } catch (err) {
      setError(err instanceof RepositoryError && err.message ? err.message : t.app.genericError)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <p className="text-sm text-fg-muted">{a.setPasswordIntro(email)}</p>
      <Field label={a.newPassword} hint={a.tempPasswordHint(MIN_PASSWORD_LENGTH)} error={fieldError}>
        {(p) => (
          <PasswordInput
            controlProps={p}
            ref={inputRef}
            required
            minLength={MIN_PASSWORD_LENGTH}
            maxLength={MAX_PASSWORD_LENGTH}
            autoComplete="new-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setFieldError(undefined)
            }}
          />
        )}
      </Field>
      <StatusMessage>{success}</StatusMessage>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" variant="primary" disabled={saving} className="w-full sm:w-auto">
        {saving ? t.app.saving : a.setPassword}
      </Button>
    </form>
  )
}
