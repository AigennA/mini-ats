import { describe, expect, it } from 'vitest'
import { parseScore, MAX_POINTS } from './result'

const valid = {
  score: 8,
  summary: '  Stark matchning mot kraven på Python och SQL.  ',
  strengths: ['Python', ' SQL '],
  gaps: ['Ingen erfarenhet av Azure'],
}

describe('parseScore', () => {
  it('godtar ett svar enligt schemat och tvättar texten', () => {
    expect(parseScore(JSON.stringify(valid))).toEqual({
      ok: true,
      value: {
        score: 8,
        summary: 'Stark matchning mot kraven på Python och SQL.',
        strengths: ['Python', 'SQL'],
        gaps: ['Ingen erfarenhet av Azure'],
      },
    })
  })

  it('avvisar betyg utanför 1–10 och decimaler', () => {
    for (const score of [0, 11, 7.5, '8']) {
      expect(parseScore(JSON.stringify({ ...valid, score })).ok).toBe(false)
    }
  })

  it('avvisar svar som inte är JSON eller saknar fält', () => {
    expect(parseScore('Betyg: 8').ok).toBe(false)
    expect(parseScore(JSON.stringify({ score: 8 })).ok).toBe(false)
    expect(parseScore(JSON.stringify({ ...valid, summary: '   ' })).ok).toBe(false)
    expect(parseScore(JSON.stringify({ ...valid, strengths: 'Python' })).ok).toBe(false)
  })

  it('begränsar antalet punkter och tar bort tomma', () => {
    const many = Array.from({ length: 9 }, (_, i) => `Punkt ${i}`)
    const result = parseScore(JSON.stringify({ ...valid, strengths: [...many, '  '], gaps: [] }))
    expect(result.ok && result.value.strengths).toHaveLength(MAX_POINTS)
    expect(result.ok && result.value.gaps).toEqual([])
  })
})
