import { Link } from 'react-router-dom'
import { t } from '@/i18n/sv'
import { QUERY, ROUTES } from '@/config'
import { daysSince } from '@/domain/overview'
import type { JobWithCount } from '@/data/repositories'
import PipelineBar from './PipelineBar'
import { Button } from './ui'

export type JobActions = {
  onOpen: () => void
  onEdit: () => void
  onToggleStatus: () => void
}

export const statusBadgeClass = (open: boolean) =>
  `shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${open ? 'bg-success-soft text-success' : 'bg-subtle text-fg-muted'}`

// Hela kortet är klickbart via titelknappen (dess ::after täcker kortet); övriga knappar
// ligger ovanpå. Så finns det bara en tabbstopp för "öppna", och skärmläsare hör titeln.
export default function JobCard({
  job,
  now,
  onOpen,
  onEdit,
  onToggleStatus,
}: { job: JobWithCount; now: Date } & JobActions) {
  const open = job.status === 'open'

  return (
    <li
      className={`relative flex flex-col gap-3 rounded-xl border border-t-4 border-line bg-surface p-4 shadow-sm transition duration-150 hover:shadow-md motion-safe:hover:-translate-y-0.5 ${
        open ? 'border-t-primary' : 'border-t-control'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="leading-snug font-semibold wrap-break-word">
            <button type="button" onClick={onOpen} className="text-left after:absolute after:inset-0 after:rounded-xl">
              {job.title}
            </button>
          </h2>
          <p className="truncate text-xs text-fg-muted">
            {[job.location, t.jobs.publishedAgo(daysSince(job.created_at, now))].filter(Boolean).join(' · ')}
          </p>
        </div>
        <span className={statusBadgeClass(open)}>{t.jobs.status[job.status]}</span>
      </div>

      <div className="space-y-1.5">
        <Link
          to={`${ROUTES.candidates}?${QUERY.job}=${job.id}`}
          className="relative z-10 text-sm font-semibold underline-offset-4 hover:underline"
        >
          {t.jobs.candidateCount(job.candidateCount)}
        </Link>
        <PipelineBar counts={job.stageCounts} showLegend />
      </div>

      <div className="relative z-10 mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <Link
          to={`${ROUTES.board}?${QUERY.job}=${job.id}`}
          aria-label={t.jobs.showBoardFor(job.title)}
          className="text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          {t.jobs.showBoard}
        </Link>
        <span className="ml-auto flex gap-2">
          <Button onClick={onEdit} aria-label={`${t.app.edit}: ${job.title}`}>
            {t.app.edit}
          </Button>
          <Button onClick={onToggleStatus}>{open ? t.jobs.close : t.jobs.reopen}</Button>
        </span>
      </div>
    </li>
  )
}
