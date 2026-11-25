import { useId, useState } from 'react'
import { t } from '@/i18n/sv'
import { useRepositories } from '@/data/RepositoriesContext'
import { formatDateTime } from '@/lib/format'
import type { Application } from '@/lib/types'
import { Button, ErrorText, StatusMessage } from './ui'

type Props = {
  application: Application
  jobTitle: string
  jobHasDescription: boolean
  hasCv: boolean
  onScored: () => Promise<void> | void
}

// AI-förslag för en ansökan (spec 001). Betyget är ett beslutsstöd: texten säger det, och
// ingenting flyttas eller avböjs automatiskt (GDPR art. 22).
export default function AiAssessment({ application, jobTitle, jobHasDescription, hasCv, onScored }: Props) {
  const repos = useRepositories()
  const hintId = useId()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState('')

  const blocked = !hasCv ? t.ai.needCv : !jobHasDescription ? t.ai.needDescription : null
  const summary = application.ai_summary
  const score = application.ai_score

  const assess = async () => {
    setError(null)
    setStatus('')
    setBusy(true)
    try {
      await repos.applications.scoreCv(application.id)
      setStatus(t.ai.done)
      await onScored()
    } catch (err) {
      setError((err instanceof Error && err.message) || t.ai.failed)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-2">
      {score !== null && summary && (
        <div className="space-y-2 rounded-md bg-subtle p-3 text-sm">
          <p className="font-semibold">{t.ai.score(score)}</p>
          <p>{summary.summary}</p>
          {summary.strengths.length > 0 && (
            <div>
              <p className="font-medium">{t.ai.strengths}</p>
              <ul className="list-disc pl-5">
                {summary.strengths.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          )}
          {summary.gaps.length > 0 && (
            <div>
              <p className="font-medium">{t.ai.gaps}</p>
              <ul className="list-disc pl-5">
                {summary.gaps.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-xs font-medium">{t.ai.disclaimer}</p>
          <p className="text-xs text-fg-muted">{t.ai.meta(summary.model, formatDateTime(summary.scored_at))}</p>
        </div>
      )}

      <StatusMessage>{status}</StatusMessage>
      <ErrorText>{error}</ErrorText>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="ai"
          className="gap-1.5"
          onClick={assess}
          disabled={busy || blocked !== null}
          aria-label={score !== null ? undefined : t.ai.assessFor(jobTitle)}
          aria-describedby={blocked ? hintId : undefined}
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
            <path d="M10 2l1.6 4.4L16 8l-4.4 1.6L10 14l-1.6-4.4L4 8l4.4-1.6zM15.5 12.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
          </svg>
          {busy ? t.ai.assessing : score !== null ? t.ai.reassess : t.ai.assess}
        </Button>
        {blocked && (
          <span id={hintId} className="text-xs text-fg-muted">
            {blocked}
          </span>
        )}
      </div>
    </div>
  )
}
