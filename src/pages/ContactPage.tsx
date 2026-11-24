import { useState } from 'react'
import { t } from '@/i18n/sv'
import { SUPPORT_EMAIL } from '@/config'
import PublicLayout from '@/components/PublicLayout'
import { Button, ErrorText, StatusMessage } from '@/components/ui'

const c = t.contact

// Adressen visas och kan kopieras, så att sidan fungerar även utan inställt e-postprogram
// (en mailto-länk gör då ingenting).
export default function ContactPage() {
  const email = SUPPORT_EMAIL ?? c.placeholderEmail
  const [status, setStatus] = useState('')
  const [error, setError] = useState<string | null>(null)

  const copy = async () => {
    setStatus('')
    setError(null)
    try {
      await navigator.clipboard.writeText(email)
      setStatus(c.copied)
    } catch {
      setError(c.copyFailed)
    }
  }

  return (
    <PublicLayout>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">{c.heading}</h1>
        <p className="leading-relaxed">{c.body}</p>
      </div>

      <div className="space-y-3 rounded-xl border border-line bg-surface p-5 shadow-sm">
        <p className="text-sm text-fg-muted">{c.emailLabel}</p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <a href={`mailto:${email}`} className="text-lg font-semibold break-all underline underline-offset-4">
            {email}
          </a>
          {!SUPPORT_EMAIL && <span className="text-sm text-fg-muted">{c.placeholderNote}</span>}
        </p>
        <Button onClick={copy}>{c.copy}</Button>
        <StatusMessage>{status}</StatusMessage>
        <ErrorText>{error}</ErrorText>
      </div>
    </PublicLayout>
  )
}
