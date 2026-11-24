import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { t } from '@/i18n/sv'
import { QUERY } from '@/config'
import { useRepositories } from '@/data/RepositoriesContext'
import { useCurrentCompany } from '@/lib/company'
import { useAsync } from '@/lib/useAsync'
import { filterCards, groupByStage, moveCard, type BoardCard } from '@/domain/board'
import { stageLabel } from '@/domain/stages'
import type { Stage } from '@/lib/types'
import KanbanBoard from '@/components/KanbanBoard'
import CandidatePanel from '@/components/CandidatePanel'
import { EmptyState, ErrorText, Field, StatusMessage, controlClass } from '@/components/ui'

type Override = { stage: Stage; position: number }

export default function BoardPage() {
  const company = useCurrentCompany()
  const repos = useRepositories()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [moveError, setMoveError] = useState<string | null>(null)
  // Flyttar som visas direkt (optimistiskt) medan de sparas.
  const [overrides, setOverrides] = useState<ReadonlyMap<string, Override>>(new Map())

  const loadBoard = useCallback(() => repos.applications.listForBoard(company.id), [repos, company.id])
  const loadJobs = useCallback(() => repos.jobs.list(company.id), [repos, company.id])
  const board = useAsync(loadBoard)
  const jobs = useAsync(loadJobs)
  const { reload } = board

  // Realtid: någon annan (eller en annan flik) ändrade tavlan.
  useEffect(() => repos.applications.subscribe(company.id, () => void reload()), [repos, company.id, reload])

  const requestedJobId = params.get(QUERY.job)
  const jobId = requestedJobId && jobs.data?.some((j) => j.id === requestedJobId) ? requestedJobId : null
  const openCandidateId = params.get(QUERY.candidate)

  const cards = useMemo(
    () => (board.data ?? []).map((c) => ({ ...c, ...overrides.get(c.id) })),
    [board.data, overrides],
  )
  const visible = filterCards(cards, { query, jobId })
  const columns = groupByStage(visible)

  const setParam = (key: string, value: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: key === QUERY.job },
    )

  const withOverride = (id: string, value: Override | null) =>
    setOverrides((prev) => {
      const next = new Map(prev)
      if (value) next.set(id, value)
      else next.delete(id)
      return next
    })

  const move = async (cardId: string, toStage: Stage, toIndex: number) => {
    // Positionen räknas bland de synliga korten, så att ordningen blir den användaren ser.
    const target = moveCard(visible, cardId, toStage, toIndex)
    const card = cards.find((c) => c.id === cardId)
    if (!target || !card) return

    setMoveError(null)
    withOverride(cardId, target)
    try {
      await repos.applications.move(cardId, target.stage, target.position)
      setStatus(t.board.moved(card.candidate_name, stageLabel(target.stage)))
      await reload()
    } catch {
      setMoveError(t.board.moveFailed)
    } finally {
      withOverride(cardId, null)
    }
  }

  const open = (card: BoardCard) => setParam(QUERY.candidate, card.candidate_id)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">{t.board.title}</h1>
          <p className="text-sm text-fg-muted">{t.board.hint}</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_16rem] lg:max-w-3xl">
        <Field label={t.candidates.search}>
          {(p) => (
            <input {...p} type="search" value={query} onChange={(e) => setQuery(e.target.value)} className={controlClass} />
          )}
        </Field>
        <Field label={t.candidates.jobFilter}>
          {(p) => (
            <select
              {...p}
              value={jobId ?? ''}
              onChange={(e) => setParam(QUERY.job, e.target.value || null)}
              className={controlClass}
            >
              <option value="">{t.candidates.allJobs}</option>
              {(jobs.data ?? []).map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>

      <StatusMessage>{status}</StatusMessage>
      <ErrorText>{board.error ? t.board.loadFailed : moveError}</ErrorText>

      {board.loading ? (
        <p className="text-sm text-fg-muted">{t.app.loading}</p>
      ) : board.error ? null : cards.length === 0 ? (
        <EmptyState>{t.board.empty}</EmptyState>
      ) : (
        <KanbanBoard columns={columns} onMove={move} onOpen={open} />
      )}

      {openCandidateId && (
        <CandidatePanel
          key={openCandidateId}
          candidateId={openCandidateId}
          jobs={jobs.data ?? []}
          onClose={() => setParam(QUERY.candidate, null)}
          onChanged={reload}
          onDeleted={async () => {
            setParam(QUERY.candidate, null)
            await reload()
          }}
        />
      )}
    </div>
  )
}
