import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ROUTES } from '@/config'
import { t } from '@/i18n/sv'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth'
import { Button, ErrorText, Field, controlClass } from '@/components/ui'
import ThemeSwitcher from '@/theme/ThemeSwitcher'
import Logo from '@/components/Logo'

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
    <main className="relative flex min-h-full items-center justify-center px-4 pt-16 pb-8">
      <div className="absolute top-4 right-4">
        <ThemeSwitcher />
      </div>
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm space-y-4 rounded-xl border border-line bg-surface p-6 shadow-sm sm:p-8"
      >
        <div className="space-y-3">
          <h1>
            <Logo />
          </h1>
          <p className="text-sm text-fg-muted">{l.subtitle}</p>
        </div>

        <Field label={l.email}>
          {(p) => (
            <input
              {...p}
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={controlClass}
            />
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

        <p className="text-center text-sm">
          <Link to={ROUTES.privacy} className="text-fg-muted underline underline-offset-2 hover:text-fg">
            {t.privacy.link}
          </Link>
        </p>
      </form>
    </main>
  )
}
