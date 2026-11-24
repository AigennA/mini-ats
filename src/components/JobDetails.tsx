import { Link } from 'react-router-dom'
import { t } from '@/i18n/sv'
import { QUERY, ROUTES } from '@/config'
import { formatDate } from '@/lib/format'
import type { JobWithCount } from '@/data/repositories'
import { Button } from './ui'

// Läsvy för ett jobb. Beskrivningen visas med sina radbrytningar, så att rubriker och
// punktlistor som skrivits som vanlig text syns som de skrevs.
export default function JobDetails({ job, onEdit }: { job: JobWithCount; onEdit: () => void }) {
  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-fg-muted">{t.jobs.fields.location}</dt>
        <dd>{job.location ?? t.app.none}</dd>
        <dt className="text-fg-muted">{t.jobs.statusLabel}</dt>
        <dd>{t.jobs.status[job.status]}</dd>
        <dt className="text-fg-muted">{t.jobs.createdLabel}</dt>
        <dd>{formatDate(job.created_at)}</dd>
        <dt className="text-fg-muted">{t.candidates.title}</dt>
        <dd>
          <Link to={`${ROUTES.board}?${QUERY.job}=${job.id}`} className="underline underline-offset-2">
            {t.jobs.candidateCount(job.candidateCount)}
          </Link>
        </dd>
      </dl>

      <section className="space-y-2">
        <h3 className="font-semibold">{t.jobs.fields.description}</h3>
        {job.description ? (
          <p className="whitespace-pre-wrap leading-relaxed">{job.description}</p>
        ) : (
          <p className="text-sm text-fg-muted">{t.jobs.noDescription}</p>
        )}
      </section>

      <Button onClick={onEdit}>{t.app.edit}</Button>
    </div>
  )
}
