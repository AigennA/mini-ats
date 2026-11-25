import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { t } from '@/i18n/sv'
import { ROUTES } from '@/config'
import { useAuth } from '@/lib/auth'
import { useCompany } from '@/lib/company'
import { Button, ErrorText } from './ui'

// Sidor som jobbar mot ett företag. En admin utan valt företag skickas till administrationen;
// en kund vars företag inte går att hämta får ett fel i stället för evig laddning.
export default function RequireCompany({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth()
  const { company, status } = useCompany()

  if (company) return children
  if (profile?.role === 'admin') return <Navigate to={ROUTES.admin} replace />

  if (status === 'missing') {
    return (
      <div className="mx-auto max-w-md space-y-3">
        <ErrorText>{t.app.companyMissing}</ErrorText>
        <Button onClick={() => signOut()}>{t.nav.signOut}</Button>
      </div>
    )
  }

  return <p className="text-sm text-fg-muted">{t.app.loading}</p>
}
