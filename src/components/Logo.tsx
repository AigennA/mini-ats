import { t } from '@/i18n/sv'

// Märket: tre kanban-kolumner som blir kortare åt höger, som kandidater som går vidare
// i processen. Färgerna kommer från tokens, så det följer ljust och mörkt läge.
// Samma form finns som public/favicon.svg.
export default function Logo({ showName = true }: { showName?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg aria-hidden="true" width="28" height="28" viewBox="0 0 32 32" className="shrink-0">
        <rect width="32" height="32" rx="8" className="fill-primary" />
        <rect x="7" y="8" width="4.5" height="16" rx="1.5" className="fill-on-primary" />
        <rect x="13.75" y="8" width="4.5" height="11" rx="1.5" className="fill-on-primary" fillOpacity={0.8} />
        <rect x="20.5" y="8" width="4.5" height="6.5" rx="1.5" className="fill-on-primary" fillOpacity={0.6} />
      </svg>
      {showName ? (
        <span className="text-base font-semibold tracking-tight">{t.app.name}</span>
      ) : (
        <span className="sr-only">{t.app.name}</span>
      )}
    </span>
  )
}
