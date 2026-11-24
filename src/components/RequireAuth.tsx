import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/lib/auth'

export default function RequireAuth({ children }: { children: ReactNode }) {
  const { session, profile, loading, signOut } = useAuth()

  if (loading) {
    return <div className="flex h-full items-center justify-center text-sm text-slate-500">Laddar…</div>
  }

  if (!session) return <Navigate to="/login" replace />

  if (!profile) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-sm">
        <p>Ditt konto har ingen åtkomst ännu. Kontakta en administratör.</p>
        <button onClick={signOut} className="underline">
          Logga ut
        </button>
      </div>
    )
  }

  return children
}
