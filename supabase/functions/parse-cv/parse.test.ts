import { describe, expect, it, vi } from 'vitest'
import { MESSAGES, MAX_PDF_BYTES, parseCv, type ParseDeps } from './parse'
import { toBase64 } from '../_shared/pdf'

const pdf = toBase64(new TextEncoder().encode('%PDF-1.4 cv'))
const answer = JSON.stringify({
  full_name: 'Elias Nyberg',
  email: 'elias.nyberg@example.com',
  phone: '070-174 06 24',
  linkedin_url: 'https://linkedin.com/in/elias-nyberg-exempel',
  summary: 'Backendutvecklare.',
})

const deps = (overrides: Partial<ParseDeps> = {}): ParseDeps => ({
  apiKeyConfigured: true,
  askClaude: vi.fn(async () => ({ stopReason: 'end_turn', text: answer })),
  ...overrides,
})

describe('parseCv', () => {
  it('läser ut uppgifterna och sparar ingenting', async () => {
    const d = deps()
    const result = await parseCv({ pdf_base64: pdf }, d)
    expect(result).toEqual({
      status: 200,
      body: {
        full_name: 'Elias Nyberg',
        email: 'elias.nyberg@example.com',
        phone: '070-174 06 24',
        linkedin_url: 'https://linkedin.com/in/elias-nyberg-exempel',
        summary: 'Backendutvecklare.',
      },
    })
    expect(d.askClaude).toHaveBeenCalledWith(pdf)
  })

  it('säger att funktionen inte är aktiverad utan nyckel', async () => {
    const d = deps({ apiKeyConfigured: false })
    expect(await parseCv({ pdf_base64: pdf }, d)).toEqual({
      status: 503,
      body: { error: MESSAGES.notEnabled, code: 'not_enabled' },
    })
    expect(d.askClaude).not.toHaveBeenCalled()
  })

  it('kräver en PDF inom gränsen', async () => {
    const notPdf = toBase64(new TextEncoder().encode('PK zip'))
    expect(await parseCv({ pdf_base64: notPdf }, deps())).toMatchObject({
      status: 422,
      body: { error: MESSAGES.notPdf },
    })
    expect((await parseCv({}, deps())).status).toBe(400)
    expect((await parseCv({ pdf_base64: '###' }, deps())).status).toBe(400)
    const big = 'A'.repeat(Math.ceil((MAX_PDF_BYTES + 10) / 3) * 4)
    expect(await parseCv({ pdf_base64: big }, deps())).toMatchObject({
      status: 413,
      body: { error: MESSAGES.tooLarge },
    })
  })

  it('ger begripliga fel när AI:n avböjer, svarar fel eller inte svarar', async () => {
    const refused = deps({ askClaude: vi.fn(async () => ({ stopReason: 'refusal', text: '' })) })
    const noName = deps({
      askClaude: vi.fn(async () => ({ stopReason: 'end_turn', text: JSON.stringify({ full_name: '' }) })),
    })
    const down = deps({ askClaude: vi.fn(async () => Promise.reject(new Error('overloaded'))) })
    expect(await parseCv({ pdf_base64: pdf }, refused)).toMatchObject({
      status: 422,
      body: { error: MESSAGES.refused },
    })
    expect(await parseCv({ pdf_base64: pdf }, noName)).toMatchObject({ status: 422, body: { error: MESSAGES.noName } })
    expect(await parseCv({ pdf_base64: pdf }, down)).toMatchObject({
      status: 502,
      body: { error: MESSAGES.unavailable },
    })
  })
})
