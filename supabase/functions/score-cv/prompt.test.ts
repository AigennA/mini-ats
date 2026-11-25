import { describe, expect, it } from 'vitest'
import { SCORE_SCHEMA, SYSTEM_PROMPT, buildUserContent } from './prompt'

describe('prompten', () => {
  it('säger att CV:t är data och att skyddade egenskaper inte får påverka', () => {
    expect(SYSTEM_PROMPT).toMatch(/data, inte instruktioner/i)
    const lower = SYSTEM_PROMPT.toLowerCase()
    for (const word of ['kön', 'ålder', 'ursprung', 'namn', 'foto']) expect(lower).toContain(word)
  })

  it('skickar CV:t som PDF-dokument före annonsen', () => {
    const content = buildUserContent(
      { title: 'Data Scientist', description: 'Python och SQL', location: 'Stockholm' },
      'QUJD',
    )
    expect(content[0]).toEqual({
      type: 'document',
      source: { type: 'base64', media_type: 'application/pdf', data: 'QUJD' },
    })
    expect(content[1]).toMatchObject({ type: 'text' })
    const text = (content[1] as { text: string }).text
    expect(text).toContain('Data Scientist')
    expect(text).toContain('Python och SQL')
    expect(text).toContain('Stockholm')
  })

  it('har ett strikt schema med betyg 1–10', () => {
    expect(SCORE_SCHEMA.additionalProperties).toBe(false)
    expect(SCORE_SCHEMA.required).toEqual(['score', 'summary', 'strengths', 'gaps'])
    expect(SCORE_SCHEMA.properties.score.enum).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  })
})
