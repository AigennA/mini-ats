import { useSyncExternalStore } from 'react'
import { t } from '@/i18n/sv'

const subscribe = (onChange: () => void) => {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

const isOnline = () => navigator.onLine

// Säger till när anslutningen är borta, så att ett misslyckat sparande inte kommer
// som en överraskning. Regionen finns alltid i DOM:en så att ändringen läses upp (WCAG 4.1.3).
export default function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, isOnline, () => true)
  return (
    <div role="status" className={online ? '' : 'bg-warning px-4 py-2 text-center text-sm text-on-warning'}>
      {online ? null : t.offline}
    </div>
  )
}
