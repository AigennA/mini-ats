import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { t } from '@/i18n/sv'
import { ROUTES } from '@/config'
import { useAuth } from '@/lib/auth'

export default function RequireAuth({ children }: { children: ReactNode }) {
  const { session, profile, loading, signOut } = useAuth()

  if (loading) {
    return <div className="flex h-full items-center justify-center text-sm text-fg-muted">{t.app.loading}</div>
  }

  if (!session) return <Navigate to={ROUTES.login} replace />

  if (!profile) {
    return (
      <main className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center text-sm">
        <p>{t.app.noAccess}</p>
        <button type="button" onClick={() => signOut()} className="underline underline-offset-2">
          {t.nav.signOut}
        </button>
      </main>
    )
  }

  return children
}
