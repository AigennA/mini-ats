import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { t } from '@/i18n/sv'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth'
import { Button, ErrorText, Field, controlClass } from '@/components/ui'

const l = t.login

export default function LoginPage() {
  const { session } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (session) return <Navigate to="/" replace />

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError(l.failed)
    setSubmitting(false)
  }

  return (
    <main className="flex min-h-full items-center justify-center px-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-xl border border-line bg-surface p-6 shadow-sm sm:p-8">
        <div>
          <h1 className="text-xl font-semibold">{t.app.name}</h1>
          <p className="text-sm text-fg-muted">{l.subtitle}</p>
        </div>

        <Field label={l.email}>
          {(p) => (
            <input {...p} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={controlClass} />
          )}
        </Field>

        <Field label={l.password}>
          {(p) => (
            <input
              {...p}
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={controlClass}
            />
          )}
        </Field>

        <ErrorText>{error}</ErrorText>

        <Button type="submit" variant="primary" disabled={submitting} className="w-full">
          {submitting ? l.submitting : l.submit}
        </Button>
      </form>
    </main>
  )
}
