// Avatar med initialer. Färgen räknas fram ur namnet, så att samma person alltid får samma färg
// utan att något sparas. Hur många färger som finns bestämmer komponenten (en källa).

const PLACEHOLDER = '?'

/** Första tecknet som användaren ser (hanterar t.ex. Å skrivet som A + ring och tecken utanför BMP). */
const firstChar = (word: string) => Array.from(word.normalize('NFC'))[0] ?? ''

export function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return PLACEHOLDER
  const first = firstChar(parts[0])
  const last = parts.length > 1 ? firstChar(parts[parts.length - 1]) : ''
  return (first + last).toLocaleUpperCase('sv')
}

export function avatarColorIndex(fullName: string, colorCount: number): number {
  let hash = 0
  for (const char of fullName.trim().normalize('NFC')) hash = (hash * 31 + char.codePointAt(0)!) >>> 0
  return hash % colorCount
}
