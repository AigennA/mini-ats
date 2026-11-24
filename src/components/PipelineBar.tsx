import { t } from '@/i18n/sv'
import { pipelineSegments, type StageCounts } from '@/domain/overview'
import { stageLabel } from '@/domain/stages'
import { STAGE_STYLES } from './stageStyles'

// Processrad: andelen kandidater per steg i stegens färger. För skärmläsare finns samma
// information som text i etiketten, så att färgen aldrig är enda bäraren av informationen.
export default function PipelineBar({ counts, showLegend = false }: { counts: StageCounts; showLegend?: boolean }) {
  const segments = pipelineSegments(counts)
  if (segments.length === 0) return <p className="text-xs text-fg-muted">{t.jobs.noCandidatesYet}</p>

  const summary = segments.map((s) => `${stageLabel(s.stage)} ${s.count}`).join(', ')
  return (
    <div className="space-y-1.5">
      <div
        role="img"
        aria-label={t.jobs.pipelineLabel(summary)}
        className="flex h-2 overflow-hidden rounded-full bg-subtle"
      >
        {segments.map((s) => (
          <span key={s.stage} className={STAGE_STYLES[s.stage].dot} style={{ width: `${s.percent}%` }} />
        ))}
      </div>
      {showLegend && (
        <ul aria-hidden="true" className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-fg-muted">
          {segments.map((s) => (
            <li key={s.stage} className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${STAGE_STYLES[s.stage].dot}`} />
              {stageLabel(s.stage)} {s.count}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
