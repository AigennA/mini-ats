import { describe, expect, it } from 'vitest'
import { buildCandidateExport, isRetentionDue, lastActivityAt } from './privacy'

const NOW = new Date('2026-11-26T12:00:00Z')

describe('lastActivityAt', () => {
  it('tar den senaste av kandidatens och ansökningarnas ändringar', () => {
    expect(
      lastActivityAt({
        created_at: '2025-01-01T00:00:00Z',
        applications: [{ updated_at: '2025-06-01T00:00:00Z' }, { updated_at: '2026-02-01T00:00:00Z' }],
      }),
    ).toBe('2026-02-01T00:00:00Z')
  })

  it('använder skapandedatum när det inte finns några ansökningar', () => {
    expect(lastActivityAt({ created_at: '2025-01-01T00:00:00Z', applications: [] })).toBe('2025-01-01T00:00:00Z')
  })
})

describe('isRetentionDue', () => {
  it('flaggar kandidater som varit inaktiva längre än gränsen', () => {
    expect(isRetentionDue('2025-11-25T12:00:00Z', NOW, 12)).toBe(true)
  })

  it('flaggar inte kandidater inom gränsen', () => {
    expect(isRetentionDue('2025-11-27T12:00:00Z', NOW, 12)).toBe(false)
  })
})

describe('buildCandidateExport', () => {
  it('samlar all data om kandidaten med jobbtitlar och historik', () => {
    const data = buildCandidateExport({
      candidate: {
        id: 'c1',
        company_id: 'co1',
        full_name: 'Anna Andersson',
        email: 'anna@example.com',
        phone: null,
        linkedin_url: 'https://linkedin.com/in/anna',
        notes: 'Bra intervju',
        cv_path: null,
        created_at: '2026-11-01T10:00:00Z',
      },
      applications: [
        {
          id: 'a1',
          company_id: 'co1',
          candidate_id: 'c1',
          job_id: 'j1',
          stage: 'interview',
          position: 1,
          ai_score: null,
          created_at: '2026-11-01T10:00:00Z',
          updated_at: '2026-11-02T10:00:00Z',
        },
      ],
      activities: [
        {
          id: 'act1',
          candidate_id: 'c1',
          job_id: 'j1',
          type: 'stage_changed',
          from_stage: 'new',
          to_stage: 'interview',
          actor_name: 'Kim Kund',
          created_at: '2026-11-02T10:00:00Z',
        },
      ],
      jobTitles: new Map([['j1', 'Frontendutvecklare']]),
      exportedAt: NOW,
    })

    expect(data).toEqual({
      exported_at: '2026-11-26T12:00:00.000Z',
      candidate: {
        full_name: 'Anna Andersson',
        email: 'anna@example.com',
        phone: null,
        linkedin_url: 'https://linkedin.com/in/anna',
        notes: 'Bra intervju',
        created_at: '2026-11-01T10:00:00Z',
      },
      applications: [
        { job: 'Frontendutvecklare', stage: 'Intervju', created_at: '2026-11-01T10:00:00Z', updated_at: '2026-11-02T10:00:00Z' },
      ],
      history: [{ at: '2026-11-02T10:00:00Z', by: 'Kim Kund', event: 'Frontendutvecklare: Ny → Intervju' }],
    })
  })

  it('tar inte med interna id:n eller företags-id', () => {
    const json = JSON.stringify(
      buildCandidateExport({
        candidate: {
          id: 'hemligt-id',
          company_id: 'co-hemligt',
          full_name: 'A',
          email: null,
          phone: null,
          linkedin_url: null,
          notes: null,
          cv_path: null,
          created_at: '2026-11-01T10:00:00Z',
        },
        applications: [],
        activities: [],
        jobTitles: new Map(),
        exportedAt: NOW,
      }),
    )
    expect(json).not.toContain('hemligt')
  })
})
