import { describe, expect, it, vi } from 'vitest'
import { MESSAGES, RATE_LIMIT_PER_HOUR, scoreApplication, type ScoreDeps } from './score'

const NOW = new Date('2026-11-25T12:00:00Z')
const PDF = new TextEncoder().encode('%PDF-1.4 test')
const APP_ID = '44444444-4444-4444-4444-44444444444a'

const answer = JSON.stringify({ score: 8, summary: 'Bra match.', strengths: ['Python'], gaps: ['Azure'] })

function deps(overrides: Partial<ScoreDeps> = {}): ScoreDeps {
  return {
    apiKeyConfigured: true,
    caller: { role: 'customer', companyId: 'co-a' },
    loadApplication: vi.fn(async () => ({
      id: APP_ID,
      company_id: 'co-a',
      cv_path: 'co-a/cand/x_cv.pdf',
      job: { title: 'Data Scientist', description: 'Python och SQL', location: 'Stockholm' },
    })),
    countRecentScores: vi.fn(async () => 0),
    downloadCv: vi.fn(async () => PDF),
    askClaude: vi.fn(async () => ({ stopReason: 'end_turn', text: answer, model: 'claude-opus-5-5' })),
    saveScore: vi.fn(async () => {}),
    now: () => NOW,
    ...overrides,
  }
}

describe('scoreApplication', () => {
  it('bedömer CV:t mot jobbet och sparar betyg, motivering, modell och tid', async () => {
    const d = deps()
    const result = await scoreApplication({ application_id: APP_ID }, d)

    expect(result).toEqual({
      status: 200,
      body: { score: 8, summary: 'Bra match.', strengths: ['Python'], gaps: ['Azure'], model: 'claude-opus-5-5' },
    })
    expect(d.askClaude).toHaveBeenCalledWith(
      { title: 'Data Scientist', description: 'Python och SQL', location: 'Stockholm' },
      expect.any(String),
    )
    expect(d.saveScore).toHaveBeenCalledWith(APP_ID, 8, {
      summary: 'Bra match.',
      strengths: ['Python'],
      gaps: ['Azure'],
      model: 'claude-opus-5-5',
      scored_at: NOW.toISOString(),
    })
  })

  it('säger att funktionen inte är aktiverad utan API-nyckel, och anropar inget', async () => {
    const d = deps({ apiKeyConfigured: false })
    expect(await scoreApplication({ application_id: APP_ID }, d)).toEqual({
      status: 503,
      body: { error: MESSAGES.notEnabled, code: 'not_enabled' },
    })
    expect(d.loadApplication).not.toHaveBeenCalled()
  })

  it('kräver ett giltigt id', async () => {
    for (const body of [null, {}, { application_id: 'inte-ett-uuid' }]) {
      expect((await scoreApplication(body, deps())).status).toBe(400)
    }
  })

  it('svarar "finns inte" för en ansökan i ett annat företag, utan att avslöja att den finns', async () => {
    const other = deps({ caller: { role: 'customer', companyId: 'co-b' } })
    const missing = deps({ loadApplication: vi.fn(async () => null) })
    const a = await scoreApplication({ application_id: APP_ID }, other)
    const b = await scoreApplication({ application_id: APP_ID }, missing)
    expect(a).toEqual(b)
    expect(a.status).toBe(404)
    expect(other.downloadCv).not.toHaveBeenCalled()
  })

  it('låter admin bedöma åt alla kunder', async () => {
    const d = deps({ caller: { role: 'admin', companyId: null } })
    expect((await scoreApplication({ application_id: APP_ID }, d)).status).toBe(200)
  })

  it('kräver CV och jobbeskrivning', async () => {
    const base = deps()
    const app = await base.loadApplication(APP_ID)
    const noCv = deps({ loadApplication: vi.fn(async () => ({ ...app!, cv_path: null })) })
    const noDescription = deps({
      loadApplication: vi.fn(async () => ({ ...app!, job: { ...app!.job, description: '  ' } })),
    })
    expect(await scoreApplication({ application_id: APP_ID }, noCv)).toMatchObject({
      status: 409,
      body: { error: MESSAGES.noCv },
    })
    expect(await scoreApplication({ application_id: APP_ID }, noDescription)).toMatchObject({
      status: 409,
      body: { error: MESSAGES.noDescription },
    })
  })

  it(`stoppar efter ${RATE_LIMIT_PER_HOUR} bedömningar per företag och timme`, async () => {
    const d = deps({ countRecentScores: vi.fn(async () => RATE_LIMIT_PER_HOUR) })
    expect(await scoreApplication({ application_id: APP_ID }, d)).toMatchObject({ status: 429 })
    expect(d.countRecentScores).toHaveBeenCalledWith('co-a', new Date(NOW.getTime() - 3_600_000).toISOString())
    expect(d.askClaude).not.toHaveBeenCalled()
  })

  it('avvisar en fil som inte är en PDF', async () => {
    const d = deps({ downloadCv: vi.fn(async () => new TextEncoder().encode('PK zip')) })
    expect(await scoreApplication({ application_id: APP_ID }, d)).toMatchObject({
      status: 422,
      body: { error: MESSAGES.notPdf },
    })
    expect(d.askClaude).not.toHaveBeenCalled()
  })

  it('sparar inget när AI:n avböjer eller svarar i fel form', async () => {
    const refused = deps({ askClaude: vi.fn(async () => ({ stopReason: 'refusal', text: '', model: 'm' })) })
    const garbled = deps({ askClaude: vi.fn(async () => ({ stopReason: 'end_turn', text: 'Betyg 8', model: 'm' })) })
    const cut = deps({ askClaude: vi.fn(async () => ({ stopReason: 'max_tokens', text: '{"score"', model: 'm' })) })

    expect(await scoreApplication({ application_id: APP_ID }, refused)).toMatchObject({
      status: 422,
      body: { error: MESSAGES.refused },
    })
    expect((await scoreApplication({ application_id: APP_ID }, garbled)).status).toBe(502)
    expect((await scoreApplication({ application_id: APP_ID }, cut)).status).toBe(502)
    for (const d of [refused, garbled, cut]) expect(d.saveScore).not.toHaveBeenCalled()
  })

  it('ger ett begripligt fel när AI-tjänsten inte svarar', async () => {
    const d = deps({ askClaude: vi.fn(async () => Promise.reject(new Error('overloaded'))) })
    expect(await scoreApplication({ application_id: APP_ID }, d)).toMatchObject({
      status: 502,
      body: { error: MESSAGES.unavailable },
    })
  })
})
