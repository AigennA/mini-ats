import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { t } from '@/i18n/sv'
import { QUERY, ROUTES } from '@/config'
import { useRepositories } from '@/data/RepositoriesContext'
import { useCurrentCompany } from '@/lib/company'
import { useAsync } from '@/lib/useAsync'
import { filterCards, groupByStage, moveCard, serverIndex, type BoardCard } from '@/domain/board'
import { stageLabel } from '@/domain/stages'
import type { Stage } from '@/lib/types'
import KanbanBoard from '@/components/KanbanBoard'
import CandidatePanel from '@/components/CandidatePanel'
import CvDropZone from '@/components/CvDropZone'
import { saveCvDraft, type CvDraft } from '@/data/cvDraft'
import { EmptyState, ErrorText, Field, StatusMessage, controlClass, linkButtonClass } from '@/components/ui'

// En flytt som visas direkt medan den sparas. `token` identifierar flytten, så att en äldre
// flytt inte tar bort en nyare. När den sparats gäller den bara tills datan visar samma steg.
type Override = { stage: Stage; position: number; token: number; saved: boolean }

let nextToken = 0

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
    () =>
      (board.data ?? []).map((c) => {
        const o = overrides.get(c.id)
        const active = o && (!o.saved || c.stage !== o.stage)
        return active ? { ...c, stage: o.stage, position: o.position } : c
      }),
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

  // Ändrar bara överskrivningen om den fortfarande hör till samma flytt.
  const updateOverride = (id: string, token: number, change: (o: Override) => Override | null) =>
    setOverrides((prev) => {
      const current = prev.get(id)
      if (!current || current.token !== token) return prev
      const next = new Map(prev)
      const value = change(current)
      if (value) next.set(id, value)
      else next.delete(id)
      return next
    })

  const move = async (cardId: string, toStage: Stage, toIndex: number) => {
    // Visas direkt bland de synliga korten; databasen får platsen i hela kolumnen.
    const target = moveCard(visible, cardId, toStage, toIndex)
    const card = cards.find((c) => c.id === cardId)
    if (!target || !card) return
    const index = serverIndex(cards, visible, cardId, toStage, toIndex)

    const token = ++nextToken
    setStatus('')
    setMoveError(null)
    setOverrides((prev) => new Map(prev).set(cardId, { ...target, token, saved: false }))
    try {
      await repos.applications.move(cardId, target.stage, index)
      updateOverride(cardId, token, (o) => ({ ...o, saved: true }))
      setStatus(t.board.moved(card.candidate_name, stageLabel(target.stage)))
      await reload()
    } catch {
      updateOverride(cardId, token, () => null)
      setMoveError(t.board.moveFailed)
    }
  }

  const open = (card: BoardCard) => setParam(QUERY.candidate, card.candidate_id)

  // Ett CV på tavlan leder till det ifyllda formuläret på Kandidater, där kandidaten sparas (spec 002).
  const navigate = useNavigate()
  const createFromCv = (draft: CvDraft) => {
    saveCvDraft(draft)
    navigate(`${ROUTES.candidates}?${QUERY.create}=1`)
  }

  return (
    // På stora skärmar fyller sidan höjden som blir över; tavlan tar resten (se KanbanBoard).
    <div className="flex flex-col gap-4 lg:min-h-0 lg:flex-1">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">{t.board.title}</h1>
          <p className="text-sm text-fg-muted">{t.board.hint}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 xl:flex-row xl:items-end">
        <div className="grid flex-1 gap-3 sm:grid-cols-[1fr_16rem] lg:max-w-3xl">
          <Field label={t.candidates.search}>
            {(p) => (
              <input
                {...p}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className={controlClass}
              />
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
        <div className="xl:w-[30rem]">
          <CvDropZone onParsed={createFromCv} />
        </div>
      </div>

      <StatusMessage>{status}</StatusMessage>
      <ErrorText>{board.error ? t.board.loadFailed : moveError}</ErrorText>

      {/* Tavlan ligger kvar om en omladdning i bakgrunden misslyckas; felet visas ovanför. */}
      {board.loading ? (
        <p className="text-sm text-fg-muted">{t.app.loading}</p>
      ) : !board.data ? null : cards.length === 0 ? (
        <EmptyState>
          <p>{t.board.empty}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link to={`${ROUTES.jobs}?${QUERY.create}=1`} className={linkButtonClass('secondary')}>
              {t.jobs.new}
            </Link>
            <Link to={`${ROUTES.candidates}?${QUERY.create}=1`} className={linkButtonClass('primary')}>
              {t.candidates.new}
            </Link>
          </div>
        </EmptyState>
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
