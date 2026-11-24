import { describe, expect, it } from 'vitest'
import { filterJobs, nextStatus, validateJob } from './jobs'
import { t } from '@/i18n/sv'

const job = (id: string, status: 'open' | 'closed') => ({ id, status })

describe('filterJobs', () => {
  const jobs = [job('a', 'open'), job('b', 'closed'), job('c', 'open')]

  it('visar bara öppna jobb med filtret open', () => {
    expect(filterJobs(jobs, 'open').map((j) => j.id)).toEqual(['a', 'c'])
  })

  it('visar bara stängda jobb med filtret closed', () => {
    expect(filterJobs(jobs, 'closed').map((j) => j.id)).toEqual(['b'])
  })

  it('visar alla jobb med filtret all', () => {
    expect(filterJobs(jobs, 'all')).toHaveLength(3)
  })
})

describe('nextStatus', () => {
  it('växlar mellan öppen och stängd', () => {
    expect(nextStatus('open')).toBe('closed')
    expect(nextStatus('closed')).toBe('open')
  })
})

describe('validateJob', () => {
  it('trimmar fälten och gör tomma valfria fält till null', () => {
    expect(validateJob({ title: '  Utvecklare ', location: '  ', description: ' Bygga saker ' })).toEqual({
      ok: true,
      values: { title: 'Utvecklare', location: null, description: 'Bygga saker' },
    })
  })

  it('kräver en titel', () => {
    expect(validateJob({ title: '   ', location: '', description: '' })).toEqual({
      ok: false,
      errors: { title: t.jobs.errors.titleRequired },
    })
  })
})
