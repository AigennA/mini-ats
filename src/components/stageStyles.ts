import type { Stage } from '@/lib/types'

// Färgklasser per steg. Skrivna fullt ut så att Tailwind hittar dem; färgerna är tokens i index.css.
export const STAGE_STYLES: Record<Stage, { dot: string; topBorder: string; leftBorder: string }> = {
  new: { dot: 'bg-stage-new', topBorder: 'border-t-stage-new', leftBorder: 'border-l-stage-new' },
  contacted: {
    dot: 'bg-stage-contacted',
    topBorder: 'border-t-stage-contacted',
    leftBorder: 'border-l-stage-contacted',
  },
  interview: {
    dot: 'bg-stage-interview',
    topBorder: 'border-t-stage-interview',
    leftBorder: 'border-l-stage-interview',
  },
  offer: { dot: 'bg-stage-offer', topBorder: 'border-t-stage-offer', leftBorder: 'border-l-stage-offer' },
  hired: { dot: 'bg-stage-hired', topBorder: 'border-t-stage-hired', leftBorder: 'border-l-stage-hired' },
  rejected: { dot: 'bg-stage-rejected', topBorder: 'border-t-stage-rejected', leftBorder: 'border-l-stage-rejected' },
}
