import { useCallback, useEffect, useId, useRef, type KeyboardEvent } from 'react'
import { IDLE_TIMEOUT_MINUTES, IDLE_WARNING_SECONDS } from '@/config'
import { t } from '@/i18n/sv'
import { useAuth } from '@/lib/auth'
import { useCompany } from '@/lib/company'
import { useIdleTimeout } from '@/lib/useIdleTimeout'
import { Button } from './ui'

const TIMEOUT_MS = IDLE_TIMEOUT_MINUTES * 60_000
const WARNING_MS = IDLE_WARNING_SECONDS * 1_000
/** Sekunder kvar då skärmläsare får en påminnelse; varje sekund vore för pratigt. */
const ANNOUNCE_AT = [30, 10]

// Loggar ut efter en tids inaktivitet och varnar först (GDPR art. 32, WCAG 2.2.1).
export default function IdleLogout() {
  const { signOut } = useAuth()
  const { stopActing } = useCompany()

  const leave = useCallback(
    (reason: 'user' | 'idle') => {
      stopActing()
      signOut(reason)
    },
    [signOut, stopActing],
  )
  const onTimeout = useCallback(() => leave('idle'), [leave])

  const { warning, secondsLeft, stayActive } = useIdleTimeout({
    enabled: true,
    timeoutMs: TIMEOUT_MS,
    warningMs: WARNING_MS,
    onTimeout,
  })

  if (!warning) return null
  return <IdleWarning secondsLeft={secondsLeft} onStay={stayActive} onSignOut={() => leave('user')} />
}

function IdleWarning({
  secondsLeft,
  onStay,
  onSignOut,
}: {
  secondsLeft: number
  onStay: () => void
  onSignOut: () => void
}) {
  const titleId = useId()
  const bodyId = useId()
  const stayRef = useRef<HTMLButtonElement>(null)
  const signOutRef = useRef<HTMLButtonElement>(null)

  // Fokus in när varningen öppnas, tillbaka dit det var när den stängs (WCAG 2.4.3).
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    stayRef.current?.focus()
    return () => {
      if (opener?.isConnected) opener.focus()
    }
  }, [])

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onStay()
      return
    }
    if (e.key !== 'Tab') return
    // Bara två knappar: Tab växlar mellan dem och lämnar aldrig dialogen.
    e.preventDefault()
    const next = document.activeElement === stayRef.current ? signOutRef.current : stayRef.current
    next?.focus()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-backdrop/50" aria-hidden="true" />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        onKeyDown={onKeyDown}
        className="relative w-full max-w-md space-y-4 rounded-xl bg-surface p-6 shadow-xl"
      >
        <h2 id={titleId} className="text-lg font-semibold">
          {t.idle.title}
        </h2>
        <div id={bodyId} className="space-y-2 text-sm">
          <p>{t.idle.body}</p>
          <p className="font-medium tabular-nums">{t.idle.countdown(secondsLeft)}</p>
        </div>
        <p role="status" className="sr-only">
          {ANNOUNCE_AT.includes(secondsLeft) ? t.idle.countdown(secondsLeft) : ''}
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button ref={signOutRef} onClick={onSignOut}>
            {t.idle.signOut}
          </Button>
          <Button ref={stayRef} variant="primary" onClick={onStay}>
            {t.idle.stay}
          </Button>
        </div>
      </div>
    </div>
  )
}
