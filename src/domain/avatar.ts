// Avatar med initialer. Färgen räknas fram ur namnet, så att samma person alltid får samma färg
// utan att något sparas. Antalet färger motsvarar tokens --color-avatar-1 … -6 i index.css.

export const AVATAR_COLOR_COUNT = 6

const PLACEHOLDER = '?'

export function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return PLACEHOLDER
  const first = parts[0][0]
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ''
  return (first + last).toLocaleUpperCase('sv')
}

export function avatarColorIndex(fullName: string): number {
  let hash = 0
  for (const char of fullName) hash = (hash * 31 + char.codePointAt(0)!) >>> 0
  return hash % AVATAR_COLOR_COUNT
}
