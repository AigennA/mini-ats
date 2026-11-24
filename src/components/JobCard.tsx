import { Link } from 'react-router-dom'
import { t } from '@/i18n/sv'
import { QUERY, ROUTES } from '@/config'
import { daysSince, pipelineSegments } from '@/domain/overview'
import { stageLabel } from '@/domain/stages'
import type { JobWithCount } from '@/data/repositories'
import { STAGE_STYLES } from './stageStyles'
import { Button } from './ui'

type Props = {
  job: JobWithCount
  now: Date
  onOpen: () => void
  onEdit: () => void
  onToggleStatus: () => void
}

// Hela kortet är klickbart via titelknappen (dess ::after täcker kortet); övriga knappar
// ligger ovanpå. Så finns det bara en tabbstopp för "öppna", och skärmläsare hör titeln.
export default function JobCard({ job, now, onOpen, onEdit, onToggleStatus }: Props) {
  const segments = pipelineSegments(job.stageCounts)
  const open = job.status === 'open'
  const summary = segments.map((s) => `${stageLabel(s.stage)} ${s.count}`).join(', ')

  return (
    <li
      className={`relative flex flex-col gap-4 rounded-xl border border-t-4 border-line bg-surface p-5 shadow-sm transition duration-150 hover:shadow-md motion-safe:hover:-translate-y-0.5 ${
        open ? 'border-t-primary' : 'border-t-control'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 className="text-lg leading-snug font-semibold wrap-break-word">
            <button type="button" onClick={onOpen} className="text-left after:absolute after:inset-0 after:rounded-xl">
              {job.title}
            </button>
          </h2>
          <p className="text-sm text-fg-muted">
            {[job.location, t.jobs.publishedAgo(daysSince(job.created_at, now))].filter(Boolean).join(' · ')}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            open ? 'bg-success-soft text-success' : 'bg-subtle text-fg-muted'
          }`}
        >
          {t.jobs.status[job.status]}
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between text-sm">
          <Link
            to={`${ROUTES.candidates}?${QUERY.job}=${job.id}`}
            className="relative z-10 font-semibold underline-offset-4 hover:underline"
          >
            {t.jobs.candidateCount(job.candidateCount)}
          </Link>
        </div>
        {segments.length === 0 ? (
          <p className="text-xs text-fg-muted">{t.jobs.noCandidatesYet}</p>
        ) : (
          <>
            <div
              role="img"
              aria-label={t.jobs.pipelineLabel(summary)}
              className="flex h-2 overflow-hidden rounded-full bg-subtle"
            >
              {segments.map((s) => (
                <span key={s.stage} className={STAGE_STYLES[s.stage].dot} style={{ width: `${s.percent}%` }} />
              ))}
            </div>
            <ul aria-hidden="true" className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-fg-muted">
              {segments.map((s) => (
                <li key={s.stage} className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${STAGE_STYLES[s.stage].dot}`} />
                  {stageLabel(s.stage)} {s.count}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="relative z-10 mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-4">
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
