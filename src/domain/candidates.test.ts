import { describe, expect, it } from 'vitest'
import { filterCandidates, validateCandidate } from './candidates'
import { t } from '@/i18n/sv'

const candidate = (id: string, full_name: string, jobIds: string[]) => ({
  id,
  full_name,
  applications: jobIds.map((job_id) => ({ job_id })),
})

describe('filterCandidates', () => {
  const list = [
    candidate('1', 'Anna Andersson', ['job-a']),
    candidate('2', 'Björn Berg', ['job-b']),
    candidate('3', 'Åsa Öberg', ['job-a', 'job-b']),
  ]

  it('returnerar alla utan filter', () => {
    expect(filterCandidates(list, { query: '', jobId: null })).toHaveLength(3)
  })

  it('söker på del av namnet oavsett versaler', () => {
    expect(filterCandidates(list, { query: 'BERG', jobId: null }).map((c) => c.id)).toEqual(['2', '3'])
  })

  it('matchar svenska tecken', () => {
    expect(filterCandidates(list, { query: 'åsa', jobId: null }).map((c) => c.id)).toEqual(['3'])
  })

  it('ignorerar mellanslag runt sökordet', () => {
    expect(filterCandidates(list, { query: '  anna ', jobId: null }).map((c) => c.id)).toEqual(['1'])
  })

  it('filtrerar på jobb', () => {
    expect(filterCandidates(list, { query: '', jobId: 'job-b' }).map((c) => c.id)).toEqual(['2', '3'])
  })

  it('kombinerar namn och jobb', () => {
    expect(filterCandidates(list, { query: 'berg', jobId: 'job-a' }).map((c) => c.id)).toEqual(['3'])
  })
})

describe('validateCandidate', () => {
  const empty = { full_name: '', email: '', phone: '', linkedin_url: '', notes: '' }

  it('normaliserar värden', () => {
    expect(
      validateCandidate({
        full_name: ' Anna Andersson ',
        email: ' Anna@Example.se ',
        phone: '',
        linkedin_url: 'linkedin.com/in/anna',
        notes: '  ',
      }),
    ).toEqual({
      ok: true,
      values: {
        full_name: 'Anna Andersson',
        email: 'anna@example.se',
        phone: null,
        linkedin_url: 'https://linkedin.com/in/anna',
        notes: null,
      },
    })
  })

  it('kräver namn', () => {
    const result = validateCandidate(empty)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors.full_name).toBe(t.candidates.errors.nameRequired)
  })

  it('avvisar ogiltig e-post', () => {
    const result = validateCandidate({ ...empty, full_name: 'A', email: 'inte-en-adress' })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors.email).toBe(t.candidates.errors.emailInvalid)
  })

  it('godtar adress med port utan protokoll', () => {
    const result = validateCandidate({ ...empty, full_name: 'A', linkedin_url: 'www.linkedin.com:443/in/anna' })
    expect(result.ok && result.values.linkedin_url).toBe('https://www.linkedin.com/in/anna')
  })

  it('avvisar länkar som inte är http eller https', () => {
    const result = validateCandidate({ ...empty, full_name: 'A', linkedin_url: 'javascript:alert(1)' })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors.linkedin_url).toBe(t.candidates.errors.urlInvalid)
  })
})
