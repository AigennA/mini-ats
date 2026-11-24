import { describe, expect, it } from 'vitest'
import { daysSince, emptyStageCounts, filterCompanies, filterUsers, jobsSummary, pipelineSegments } from './overview'

const counts = (partial: Partial<Record<string, number>>) => ({ ...emptyStageCounts(), ...partial })

describe('jobsSummary', () => {
  it('räknar öppna jobb, kandidater i process och anställda', () => {
    expect(
      jobsSummary([
        { status: 'open', stageCounts: counts({ new: 2, interview: 1, hired: 1 }) },
        { status: 'closed', stageCounts: counts({ offer: 1, rejected: 3, hired: 2 }) },
      ]),
    ).toEqual({ openJobs: 1, inProcess: 4, hired: 3 })
  })
})

describe('pipelineSegments', () => {
  it('ger steg med andel i procent och hoppar över tomma steg', () => {
    expect(pipelineSegments(counts({ new: 1, interview: 3 }))).toEqual([
      { stage: 'new', count: 1, percent: 25 },
      { stage: 'interview', count: 3, percent: 75 },
    ])
  })

  it('är tom när jobbet saknar kandidater', () => {
    expect(pipelineSegments(emptyStageCounts())).toEqual([])
  })
})

describe('daysSince', () => {
  const local = (y: number, m: number, d: number, h: number) => new Date(y, m - 1, d, h).toISOString()

  it('räknar kalenderdagar, inte 24-timmarsperioder', () => {
    expect(daysSince(local(2026, 11, 14, 10), new Date(2026, 10, 26, 9))).toBe(12)
    expect(daysSince(local(2026, 11, 26, 8), new Date(2026, 10, 26, 9))).toBe(0)
    // Publicerat sent i går, tittat på tidigt i dag: en dag, inte "i dag".
    expect(daysSince(local(2026, 11, 25, 23), new Date(2026, 10, 26, 9))).toBe(1)
  })

  it('blir aldrig negativ (nytt jobb eller klockskillnad mot servern)', () => {
    expect(daysSince(local(2026, 11, 26, 10), new Date(2026, 10, 26, 9))).toBe(0)
  })
})

describe('filterUsers', () => {
  const users = [
    { full_name: 'Kim Kund', email: 'kim@bolag.se', role: 'customer' as const },
    { full_name: null, email: 'ada@admin.se', role: 'admin' as const },
  ]

  it('söker på namn och e-post', () => {
    expect(filterUsers(users, { query: 'KIM', role: 'all' })).toHaveLength(1)
    expect(filterUsers(users, { query: 'admin.se', role: 'all' })).toHaveLength(1)
  })

  it('filtrerar på roll', () => {
    expect(filterUsers(users, { query: '', role: 'admin' })).toEqual([users[1]])
  })
})

describe('filterCompanies', () => {
  it('söker på namn', () => {
    expect(filterCompanies([{ name: 'Testbolaget AB' }, { name: 'Nordbolaget' }], ' nord ')).toEqual([
      { name: 'Nordbolaget' },
    ])
  })
})
