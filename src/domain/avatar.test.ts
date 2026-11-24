import { describe, expect, it } from 'vitest'
import { AVATAR_COLOR_COUNT, avatarColorIndex, initials } from './avatar'

describe('initials', () => {
  it.each([
    ['Sara Lindqvist', 'SL'],
    ['Noor', 'N'],
    ['  lina   holm ', 'LH'],
    ['Anna Maria von Berg', 'AB'],
    ['Åsa Öberg', 'ÅÖ'],
    ['', '?'],
  ])('%j ger %s', (name, expected) => {
    expect(initials(name)).toBe(expected)
  })
})

describe('avatarColorIndex', () => {
  it('ger alltid samma färg för samma namn', () => {
    expect(avatarColorIndex('Sara Lindqvist')).toBe(avatarColorIndex('Sara Lindqvist'))
  })

  it('håller sig inom antalet färger', () => {
    for (const name of ['A', 'Lina Holm', 'Oskar Dahl', 'Noor Haddad', 'Viktor Ek', 'Freja Nord', '']) {
      const index = avatarColorIndex(name)
      expect(index).toBeGreaterThanOrEqual(0)
      expect(index).toBeLessThan(AVATAR_COLOR_COUNT)
    }
  })

  it('sprider vanliga namn över flera färger', () => {
    const names = ['Lina Holm', 'Oskar Dahl', 'Noor Haddad', 'Viktor Ek', 'Freja Nord', 'Sara Lindqvist']
    expect(new Set(names.map(avatarColorIndex)).size).toBeGreaterThanOrEqual(3)
  })
})
