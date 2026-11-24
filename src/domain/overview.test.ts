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
  it('räknar hela dagar', () => {
    expect(daysSince('2026-11-14T10:00:00Z', new Date('2026-11-26T09:00:00Z'))).toBe(11)
    expect(daysSince('2026-11-26T08:00:00Z', new Date('2026-11-26T09:00:00Z'))).toBe(0)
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
