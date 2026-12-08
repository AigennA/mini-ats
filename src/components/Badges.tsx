import { t } from '@/i18n/sv'

// Märken som delas av tavlan och kandidatlistan. De är aria-hidden: den som använder dem lägger
// samma information i knappens namn eller beskrivning, så att skärmläsare får den en gång.

/** CV finns eller saknas: ikon, text och färg (inte bara färg). */
export function CvBadge({ hasCv }: { hasCv: boolean }) {
  return (
    <span
      aria-hidden="true"
      data-cv-badge
      className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
        hasCv ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'
      }`}
    >
      <svg width="10" height="10" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3">
        <path d={hasCv ? 'M4 10.5l4 4 8-9' : 'M5 5l10 10M15 5L5 15'} />
      </svg>
      <span>{t.board.cvBadge}</span>
    </span>
  )
}

/** AI-förslagets betyg. Omvända färger (mörkt i ljust läge, ljust i mörkt) och samma ikon som AI-knappen. */
export function AiBadge({ score }: { score: number }) {
  return (
    <span
      aria-hidden="true"
      data-ai-badge
      className="inline-flex shrink-0 items-center gap-1 rounded-md bg-fg px-1.5 py-0.5 text-xs font-bold whitespace-nowrap text-surface shadow-sm"
    >
      <svg width="11" height="11" viewBox="0 0 20 20" fill="currentColor">
        <path d="M10 2l1.6 4.4L16 8l-4.4 1.6L10 14l-1.6-4.4L4 8l4.4-1.6zM15.5 12.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
      </svg>
      <span>{t.ai.badge(score)}</span>
    </span>
  )
}
