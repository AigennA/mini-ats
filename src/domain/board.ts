import { STAGES } from './stages'
import type { Stage } from '@/lib/types'

// Ren logik för kanban-tavlan. Ett kort är en ansökan (kandidat + jobb + steg).

export type BoardCard = {
  id: string
  candidate_id: string
  job_id: string
  stage: Stage
  position: number
  candidate_name: string
  job_title: string
  ai_score: number | null
  /** Om kandidaten har ett uppladdat CV (visas som märke på kortet). */
  has_cv: boolean
}

export type BoardColumn = { stage: Stage; cards: BoardCard[] }

export type BoardFilter = { query: string; jobId: string | null }

/** Avstånd mellan kort som läggs först eller sist i en kolumn. */
export const POSITION_STEP = 1

const byPosition = (a: BoardCard, b: BoardCard) => a.position - b.position || a.id.localeCompare(b.id)

export function groupByStage(cards: BoardCard[]): BoardColumn[] {
  return STAGES.map((stage) => ({
    stage,
    cards: cards.filter((c) => c.stage === stage).sort(byPosition),
  }))
}

export function filterCards(cards: BoardCard[], { query, jobId }: BoardFilter): BoardCard[] {
  const needle = query.trim().toLocaleLowerCase('sv')
  return cards.filter(
    (c) => (!needle || c.candidate_name.toLocaleLowerCase('sv').includes(needle)) && (!jobId || c.job_id === jobId),
  )
}

/** Position mellan två grannar (bråktal), så att bara det flyttade kortet behöver sparas. */
export function positionBetween(before: number | undefined, after: number | undefined): number {
  if (before === undefined && after === undefined) return 0
  if (before === undefined) return after! - POSITION_STEP
  if (after === undefined) return before + POSITION_STEP
  return (before + after) / 2
}

/**
 * Var hamnar kortet om det släpps på plats `toIndex` i kolumnen `toStage`?
 * `toIndex` räknas i målkolumnen utan det flyttade kortet. Returnerar null om inget ändras.
 */
export function moveCard(
  cards: BoardCard[],
  cardId: string,
  toStage: Stage,
  toIndex: number,
): { stage: Stage; position: number } | null {
  const moving = cards.find((c) => c.id === cardId)
  if (!moving) return null

  const target = cards.filter((c) => c.stage === toStage && c.id !== cardId).sort(byPosition)
  const index = Math.max(0, Math.min(toIndex, target.length))

  if (moving.stage === toStage) {
    const current = cards
      .filter((c) => c.stage === toStage)
      .sort(byPosition)
      .findIndex((c) => c.id === cardId)
    if (current === index) return null
  }

  return { stage: toStage, position: positionBetween(target[index - 1]?.position, target[index]?.position) }
}

/**
 * Översätter en plats bland de synliga korten (filtret kan dölja kort) till en plats i hela
 * kolumnen, som databasen numrerar om. Kortet hamnar före det synliga kort det släpptes på,
 * eller direkt efter det sista synliga kortet.
 */
export function serverIndex(
  all: BoardCard[],
  visible: BoardCard[],
  cardId: string,
  toStage: Stage,
  toIndex: number,
): number {
  const inColumn = (c: BoardCard) => c.stage === toStage && c.id !== cardId
  const column = all.filter(inColumn).sort(byPosition)
  const visibleColumn = visible.filter(inColumn).sort(byPosition)

  const anchor = visibleColumn[Math.max(0, toIndex)]
  if (anchor) return column.findIndex((c) => c.id === anchor.id)

  const last = visibleColumn.at(-1)
  return last ? column.findIndex((c) => c.id === last.id) + 1 : column.length
}

/** Nästa eller föregående steg, eller null vid kanten. */
export function stepStage(stage: Stage, direction: 1 | -1): Stage | null {
  return STAGES[STAGES.indexOf(stage) + direction] ?? null
}
