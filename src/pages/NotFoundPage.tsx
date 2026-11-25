import { Link } from 'react-router-dom'
import { t } from '@/i18n/sv'
import PublicLayout from '@/components/PublicLayout'
import { linkButtonClass } from '@/components/ui'

// Okända adresser får ett tydligt besked i stället för att tyst skickas till startsidan,
// så att en felstavad eller gammal länk inte ser ut som att något försvann.
export default function NotFoundPage() {
  return (
    <PublicLayout showBack={false}>
      <div className="space-y-4 py-8 text-center">
        <h1 className="font-brand text-2xl font-bold tracking-tight">{t.notFound.title}</h1>
        <p className="text-fg-muted">{t.notFound.body}</p>
        <Link to="/" className={linkButtonClass('primary')}>
          {t.notFound.home}
        </Link>
      </div>
    </PublicLayout>
  )
}
