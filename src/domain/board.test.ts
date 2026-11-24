import { describe, expect, it } from 'vitest'
import { filterCards, groupByStage, moveCard, positionBetween, stepStage } from './board'
import type { BoardCard } from './board'

const card = (id: string, stage: BoardCard['stage'], position: number, extra: Partial<BoardCard> = {}): BoardCard => ({
  id,
  candidate_id: `c-${id}`,
  job_id: 'job-1',
  stage,
  position,
  candidate_name: `Kandidat ${id}`,
  job_title: 'Utvecklare',
  ...extra,
})

describe('groupByStage', () => {
  it('ger en kolumn per steg i rätt ordning, även tomma', () => {
    const board = groupByStage([card('a', 'interview', 0)])
    expect(board.map((c) => c.stage)).toEqual(['new', 'contacted', 'interview', 'offer', 'hired', 'rejected'])
    expect(board.find((c) => c.stage === 'interview')!.cards.map((x) => x.id)).toEqual(['a'])
    expect(board.find((c) => c.stage === 'new')!.cards).toEqual([])
  })

  it('sorterar korten på position inom kolumnen', () => {
    const board = groupByStage([card('a', 'new', 2), card('b', 'new', -1), card('c', 'new', 0.5)])
    expect(board[0].cards.map((x) => x.id)).toEqual(['b', 'c', 'a'])
  })
})

describe('filterCards', () => {
  const cards = [
    card('1', 'new', 0, { candidate_name: 'Anna Andersson', job_id: 'j1' }),
    card('2', 'new', 1, { candidate_name: 'Björn Berg', job_id: 'j2' }),
  ]

  it('filtrerar på kandidatnamn oavsett versaler', () => {
    expect(filterCards(cards, { query: 'ANNA', jobId: null }).map((c) => c.id)).toEqual(['1'])
  })

  it('filtrerar på jobb', () => {
    expect(filterCards(cards, { query: '', jobId: 'j2' }).map((c) => c.id)).toEqual(['2'])
  })
})

describe('positionBetween', () => {
  it('ger 0 i en tom kolumn', () => expect(positionBetween(undefined, undefined)).toBe(0))
  it('hamnar före första kortet', () => expect(positionBetween(undefined, 5)).toBeLessThan(5))
  it('hamnar efter sista kortet', () => expect(positionBetween(5, undefined)).toBeGreaterThan(5))
  it('hamnar mellan två kort', () => {
    const p = positionBetween(1, 2)
    expect(p).toBeGreaterThan(1)
    expect(p).toBeLessThan(2)
  })
})

describe('moveCard', () => {
  const cards = [card('a', 'new', 0), card('b', 'new', 1), card('c', 'new', 2), card('d', 'interview', 0)]

  it('flyttar till en tom kolumn', () => {
    expect(moveCard(cards, 'a', 'offer', 0)).toEqual({ stage: 'offer', position: 0 })
  })

  it('flyttar först i en annan kolumn', () => {
    const move = moveCard(cards, 'a', 'interview', 0)!
    expect(move.stage).toBe('interview')
    expect(move.position).toBeLessThan(0)
  })

  it('flyttar sist i en annan kolumn', () => {
    const move = moveCard(cards, 'a', 'interview', 1)!
    expect(move.position).toBeGreaterThan(0)
  })

  it('flyttar nedåt inom samma kolumn', () => {
    // a läggs efter c: mellan c (2) och slutet
    const move = moveCard(cards, 'a', 'new', 2)!
    expect(move).toEqual({ stage: 'new', position: expect.any(Number) })
    expect(move.position).toBeGreaterThan(2)
  })

  it('flyttar uppåt inom samma kolumn', () => {
    // c läggs mellan a (0) och b (1)
    const move = moveCard(cards, 'c', 'new', 1)!
    expect(move.position).toBeGreaterThan(0)
    expect(move.position).toBeLessThan(1)
  })

  it('returnerar null när kortet inte flyttas', () => {
    expect(moveCard(cards, 'b', 'new', 1)).toBeNull()
  })

  it('returnerar null för ett okänt kort', () => {
    expect(moveCard(cards, 'x', 'new', 0)).toBeNull()
  })
})

describe('stepStage', () => {
  it('ger nästa och föregående steg', () => {
    expect(stepStage('new', 1)).toBe('contacted')
    expect(stepStage('contacted', -1)).toBe('new')
  })

  it('stannar vid kanterna', () => {
    expect(stepStage('new', -1)).toBeNull()
    expect(stepStage('rejected', 1)).toBeNull()
  })
})
