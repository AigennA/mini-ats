import type { Stage } from '@/lib/types'

// Färgklasser per steg. Skrivna fullt ut så att Tailwind hittar dem; färgerna är tokens i index.css.
export const STAGE_STYLES: Record<Stage, { dot: string; topBorder: string }> = {
  new: { dot: 'bg-stage-new', topBorder: 'border-t-stage-new' },
  contacted: { dot: 'bg-stage-contacted', topBorder: 'border-t-stage-contacted' },
  interview: { dot: 'bg-stage-interview', topBorder: 'border-t-stage-interview' },
  offer: { dot: 'bg-stage-offer', topBorder: 'border-t-stage-offer' },
  hired: { dot: 'bg-stage-hired', topBorder: 'border-t-stage-hired' },
  rejected: { dot: 'bg-stage-rejected', topBorder: 'border-t-stage-rejected' },
}
