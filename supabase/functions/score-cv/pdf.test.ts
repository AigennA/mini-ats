import { describe, expect, it } from 'vitest'
import { isPdf } from './pdf'

const bytes = (text: string) => new TextEncoder().encode(text)

describe('isPdf', () => {
  it('känner igen en PDF på de första byten, inte på filnamnet', () => {
    expect(isPdf(bytes('%PDF-1.7\n...'))).toBe(true)
  })

  it('avvisar annat innehåll som laddats upp som PDF', () => {
    expect(isPdf(bytes('PK\u0003\u0004 word'))).toBe(false)
    expect(isPdf(bytes('<html>'))).toBe(false)
    expect(isPdf(bytes('%PD'))).toBe(false)
    expect(isPdf(new Uint8Array())).toBe(false)
  })
})
