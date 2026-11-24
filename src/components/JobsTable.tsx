import { Link } from 'react-router-dom'
import { t } from '@/i18n/sv'
import { QUERY, ROUTES } from '@/config'
import { daysSince } from '@/domain/overview'
import type { JobWithCount } from '@/data/repositories'
import type { JobActions } from './JobCard'
import { statusBadgeClass } from './JobCard'
import PipelineBar from './PipelineBar'
import { Button } from './ui'

const c = t.jobs.columns

// Kompakt listvy för många jobb. Rubriken öppnar detaljerna; på små skärmar scrollar tabellen i sidled.
export default function JobsTable({
  jobs,
  now,
  actionsFor,
}: {
  jobs: JobWithCount[]
  now: Date
  actionsFor: (job: JobWithCount) => JobActions
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface shadow-sm">
      <table className="w-full min-w-[48rem] text-left text-sm">
        <caption className="sr-only">{t.jobs.title}</caption>
        <thead className="border-b border-line bg-subtle text-xs font-semibold text-fg-muted">
          <tr>
            <th scope="col" className="px-4 py-3">
              {c.title}
            </th>
            <th scope="col" className="px-4 py-3">
              {c.location}
            </th>
            <th scope="col" className="px-4 py-3">
              {c.candidates}
            </th>
            <th scope="col" className="w-48 px-4 py-3">
              {c.process}
            </th>
            <th scope="col" className="px-4 py-3">
              {c.published}
            </th>
            <th scope="col" className="px-4 py-3">
              <span className="sr-only">{t.admin.columns.actions}</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {jobs.map((job) => {
            const { onOpen, onEdit, onToggleStatus } = actionsFor(job)
            const open = job.status === 'open'
            return (
              <tr key={job.id} className="hover:bg-subtle/60">
                <td className="px-4 py-3">
                  <span className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onOpen}
                      className="text-left font-semibold underline-offset-4 hover:underline"
                    >
                      {job.title}
                    </button>
                    <span className={statusBadgeClass(open)}>{t.jobs.status[job.status]}</span>
                  </span>
                </td>
                <td className="px-4 py-3 text-fg-muted">{job.location ?? t.app.none}</td>
                <td className="px-4 py-3">
                  <Link
                    to={`${ROUTES.candidates}?${QUERY.job}=${job.id}`}
                    className="tabular-nums underline-offset-4 hover:underline"
                  >
                    {job.candidateCount}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <PipelineBar counts={job.stageCounts} />
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-fg-muted">
                  {t.jobs.publishedAgo(daysSince(job.created_at, now))}
                </td>
                <td className="px-4 py-3">
                  <span className="flex justify-end gap-2">
                    <Link
                      to={`${ROUTES.board}?${QUERY.job}=${job.id}`}
                      aria-label={t.jobs.showBoardFor(job.title)}
                      className="self-center text-sm font-semibold whitespace-nowrap text-primary underline-offset-4 hover:underline"
                    >
                      {t.jobs.showBoard}
                    </Link>
                    <Button onClick={onEdit} aria-label={`${t.app.edit}: ${job.title}`}>
                      {t.app.edit}
                    </Button>
                    <Button onClick={onToggleStatus}>{open ? t.jobs.close : t.jobs.reopen}</Button>
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
