import { describe, expect, it } from 'vitest'
import { avatarColorIndex, initials } from './avatar'

const COLORS = 6

describe('initials', () => {
  it.each([
    ['Sara Lindqvist', 'SL'],
    ['Noor', 'N'],
    ['  lina   holm ', 'LH'],
    ['Anna Maria von Berg', 'AB'],
    ['Åsa Öberg', 'ÅÖ'],
    ['Åsa Berg', 'ÅB'],
    ['𝓐nna Berg', '𝓐B'],
    ['', '?'],
  ])('%j ger %s', (name, expected) => {
    expect(initials(name)).toBe(expected)
  })
})

describe('avatarColorIndex', () => {
  it('ger alltid samma färg för samma namn, även med blanksteg runt', () => {
    expect(avatarColorIndex('Sara Lindqvist', COLORS)).toBe(avatarColorIndex(' Sara Lindqvist ', COLORS))
  })

  it('håller sig inom antalet färger', () => {
    for (const name of ['A', 'Lina Holm', 'Oskar Dahl', 'Noor Haddad', 'Viktor Ek', 'Freja Nord', '']) {
      const index = avatarColorIndex(name, COLORS)
      expect(index).toBeGreaterThanOrEqual(0)
      expect(index).toBeLessThan(COLORS)
    }
  })

  it('sprider vanliga namn över flera färger', () => {
    const names = ['Lina Holm', 'Oskar Dahl', 'Noor Haddad', 'Viktor Ek', 'Freja Nord', 'Sara Lindqvist']
    expect(new Set(names.map((n) => avatarColorIndex(n, COLORS))).size).toBeGreaterThanOrEqual(3)
  })
})
