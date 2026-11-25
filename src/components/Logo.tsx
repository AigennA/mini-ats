import { t } from '@/i18n/sv'

// Märket: tre kanban-kolumner som blir kortare åt höger, som kandidater som går vidare
// i processen. Ordmärket sätts i Sora med "ATS" i accentfärgen. Färgerna kommer från tokens,
// så det följer ljust och mörkt läge; tone="onBrand" används på den mörka varumärkesytan.
// Samma form finns som public/favicon.svg.

const TONES = {
  default: { tile: 'fill-primary', bars: 'fill-on-primary', name: '', accent: 'text-primary' },
  onBrand: { tile: 'fill-on-brand', bars: 'fill-brand', name: 'text-on-brand', accent: 'text-on-brand-muted' },
} as const

// md i menyer (28 px). lg på inloggningssidans varumärkesyta: 36 px på mobil, 40 px på stora skärmar.
const SIZES = {
  md: { mark: 'h-7 w-7', text: 'text-lg' },
  lg: { mark: 'h-9 w-9 lg:h-10 lg:w-10', text: 'text-2xl lg:text-3xl' },
} as const

export default function Logo({
  showName = true,
  tone = 'default',
  size = 'md',
}: {
  showName?: boolean
  tone?: keyof typeof TONES
  size?: keyof typeof SIZES
}) {
  const c = TONES[tone]
  const s = SIZES[size]
  const [first, accent] = t.app.nameParts

  return (
    <span className="inline-flex items-center gap-2.5">
      <svg aria-hidden="true" viewBox="0 0 32 32" className={`shrink-0 ${s.mark}`}>
        <rect width="32" height="32" rx="8" className={c.tile} />
        <rect x="7" y="8" width="4.5" height="16" rx="1.5" className={c.bars} />
        <rect x="13.75" y="8" width="4.5" height="11" rx="1.5" className={c.bars} fillOpacity={0.8} />
        <rect x="20.5" y="8" width="4.5" height="6.5" rx="1.5" className={c.bars} fillOpacity={0.6} />
      </svg>
      {showName ? (
        <span className={`font-brand font-bold tracking-tight ${s.text} ${c.name}`}>
          {first}
          <span className={c.accent}>{accent}</span>
        </span>
      ) : (
        <span className="sr-only">{t.app.name}</span>
      )}
    </span>
  )
}
