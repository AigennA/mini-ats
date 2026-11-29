import { describe, expect, it } from 'vitest'
import { parseExtraction } from './result'

const ok = {
  full_name: '  Elias Nyberg ',
  email: 'Elias.Nyberg@Example.com',
  phone: ' 070-174 06 24 ',
  linkedin_url: 'linkedin.com/in/elias-nyberg-exempel',
  summary: ' Backendutvecklare med fem års erfarenhet av C# och .NET. ',
}

describe('parseExtraction', () => {
  it('tvättar ett svar enligt schemat', () => {
    expect(parseExtraction(JSON.stringify(ok))).toEqual({
      ok: true,
      value: {
        full_name: 'Elias Nyberg',
        email: 'elias.nyberg@example.com',
        phone: '070-174 06 24',
        linkedin_url: 'https://linkedin.com/in/elias-nyberg-exempel',
        summary: 'Backendutvecklare med fem års erfarenhet av C# och .NET.',
      },
    })
  })

  it('lämnar fält tomma när de inte ser rätt ut, i stället för att gissa', () => {
    const result = parseExtraction(
      JSON.stringify({
        ...ok,
        email: 'inte en adress',
        phone: 'ring mig',
        linkedin_url: 'Masterexamen i statistik från Uppsala universitet',
      }),
    )
    expect(result).toMatchObject({ ok: true, value: { email: '', phone: '', linkedin_url: '' } })
  })

  it('godtar bara LinkedIn-profiler', () => {
    const other = parseExtraction(JSON.stringify({ ...ok, linkedin_url: 'https://example.com/in/elias' }))
    expect(other).toMatchObject({ ok: true, value: { linkedin_url: '' } })
    const www = parseExtraction(JSON.stringify({ ...ok, linkedin_url: 'https://www.linkedin.com/in/elias-n/' }))
    expect(www).toMatchObject({ ok: true, value: { linkedin_url: 'https://www.linkedin.com/in/elias-n/' } })
  })

  it('kräver ett namn', () => {
    expect(parseExtraction(JSON.stringify({ ...ok, full_name: '  ' })).ok).toBe(false)
  })

  it('avvisar text som inte är JSON och begränsar längder', () => {
    expect(parseExtraction('Namn: Elias').ok).toBe(false)
    const long = parseExtraction(JSON.stringify({ ...ok, summary: 'x'.repeat(2000) }))
    expect(long.ok && long.value.summary.length).toBeLessThanOrEqual(500)
  })
})
