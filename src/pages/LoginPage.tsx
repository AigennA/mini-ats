import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ROUTES } from '@/config'
import { t } from '@/i18n/sv'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth'
import { Button, ErrorText, Field, controlClass } from '@/components/ui'
import ThemeSwitcher from '@/theme/ThemeSwitcher'
import Logo from '@/components/Logo'
import { ContactLink } from '@/components/ContactLink'
import OfflineBanner from '@/components/OfflineBanner'
import { writeLastActivity } from '@/lib/idle'
import { clearSignOutReason, readSignOutReason } from '@/lib/signOutReason'

const l = t.login

// Två delar: till vänster en varumärkesyta som berättar vad tjänsten är, till höger formuläret.
// På mobil krymper varumärkesytan till ett band överst.
export default function LoginPage() {
  const { session } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  // Läses en gång: varför man senast loggades ut, om det inte var ens eget val.
  const [signedOutReason] = useState(readSignOutReason)

  if (session) return <Navigate to="/" replace />

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    // Ny klocka för inaktivitet innan sessionen finns, så att en gammal tidpunkt inte loggar ut direkt.
    writeLastActivity(Date.now())
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError(l.failed)
    else clearSignOutReason()
    setSubmitting(false)
  }

  const signedOutMessage =
    signedOutReason === 'idle' ? l.signedOutIdle : signedOutReason === 'expired' ? l.signedOutExpired : null

  return (
    // På mobil är varumärkesbandet en tredjedel av skärmen och formuläret centreras i resten,
    // så att det varken ligger tätt under bandet eller lämnar en stor tom yta nedanför.
    <div className="relative grid min-h-full grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-1">
      {/* Temaväljaren hör till hela sidan: övre högra hörnet, i höjd med logotypen och lika stor. */}
      <div className="absolute top-9 right-6 z-10 sm:right-10 lg:top-15 lg:right-8">
        <ThemeSwitcher size="sm" />
      </div>
      <aside className="flex min-h-[33dvh] flex-col justify-between gap-8 bg-brand px-6 py-8 text-on-brand sm:px-10 lg:px-14 lg:py-14">
        <Logo tone="onBrand" size="lg" />
        <div className="space-y-6">
          <p className="font-brand text-2xl font-bold tracking-tight sm:text-4xl">{l.tagline}</p>
          <ul className="hidden space-y-3 text-on-brand-muted sm:block">
            {l.features.map((feature) => (
              <li key={feature} className="flex items-center gap-3">
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  className="shrink-0 text-on-brand"
                >
                  <path d="M4 10.5l4 4 8-9" />
                </svg>
                {feature}
              </li>
            ))}
          </ul>
          <StageStripes />
        </div>
        <MiniBoard />
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-8 lg:py-12">
        <form onSubmit={onSubmit} className="w-full max-w-sm space-y-5">
          <div className="space-y-1">
            <h1 className="font-brand text-2xl font-bold tracking-tight">{l.title}</h1>
            <p className="text-sm text-fg-muted">{l.subtitle}</p>
          </div>

          <OfflineBanner />
          {signedOutMessage && (
            <p role="status" className="rounded-md bg-subtle px-3 py-2 text-sm">
              {signedOutMessage}
            </p>
          )}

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

          <p className="flex justify-center gap-5 text-sm">
            <Link to={ROUTES.privacy} className="text-fg-muted underline underline-offset-2 hover:text-fg">
              {t.privacy.link}
            </Link>
            <ContactLink />
          </p>
        </form>
      </main>
    </div>
  )
}

// Dekorativ miniatyr av tavlan, ritad med samma stegfärger som appen. Kortens linjer har
// kolumnens stegfärg, så att färgen binder ihop kort och steg. Inga bilder behövs.
const MINI_COLUMNS = [
  { dot: 'bg-stage-new', cards: 3 },
  { dot: 'bg-stage-interview', cards: 2 },
  { dot: 'bg-stage-hired', cards: 1 },
]

// På små skärmar får miniatyrtavlan inte plats; stegens färger visas i stället som linjer.
function StageStripes() {
  return (
    <div aria-hidden="true" data-testid="login-stripes" className="flex gap-3 lg:hidden">
      {MINI_COLUMNS.map((column) => (
        <span key={column.dot} className={`h-2 flex-1 rounded-full ${column.dot}`} />
      ))}
    </div>
  )
}

function MiniBoard() {
  return (
    <div aria-hidden="true" className="hidden gap-3 lg:grid lg:grid-cols-3">
      {MINI_COLUMNS.map((column) => (
        <div key={column.dot} className="space-y-2 rounded-xl bg-on-brand/10 p-3">
          <span className={`block h-2 w-2 rounded-full ${column.dot}`} />
          {Array.from({ length: column.cards }, (_, i) => (
            <div key={i} className="flex items-center gap-2 rounded-lg bg-on-brand/15 p-2">
              <span className="h-5 w-5 shrink-0 rounded-full bg-on-brand/40" />
              <span className={`h-2 flex-1 rounded-full ${column.dot}`} />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
