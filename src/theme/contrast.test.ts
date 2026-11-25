// @vitest-environment node
/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrastRatio } from './contrast'

// Läser färgtokens direkt ur index.css och kontrollerar WCAG 2.2 AA i både ljust och mörkt läge.
// Ändrar någon en färg så att kontrasten blir för låg, blir CI röd.
// (Filen läses från disk: Vitest bearbetar CSS-importer och ger inte källtexten.)

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')

function tokens(block: string): Record<string, string> {
  return Object.fromEntries([...block.matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]))
}

const light = tokens(css.match(/@theme\s*{([\s\S]*?)}/)![1])
const darkBlock = css.match(/\[data-theme=['"]?dark['"]?\]\s*{([\s\S]*?)}/)
const dark = { ...light, ...tokens(darkBlock?.[1] ?? '') }

const TEXT = 4.5 // WCAG 1.4.3
const UI = 3 // WCAG 1.4.11 (kontroller, fokus)

const pairs: [fg: string, bg: string, min: number][] = [
  ['fg', 'canvas', TEXT],
  ['fg', 'surface', TEXT],
  ['fg', 'subtle', TEXT],
  ['fg-muted', 'canvas', TEXT],
  ['fg-muted', 'surface', TEXT],
  ['fg-muted', 'subtle', TEXT],
  ['on-primary', 'primary', TEXT],
  ['on-primary', 'primary-hover', TEXT],
  // AI-knappens färgövergång går från primary till stage-interview.
  ['on-primary', 'stage-interview', TEXT],
  ['danger', 'surface', TEXT],
  ['danger', 'danger-soft', TEXT],
  ['success', 'surface', TEXT],
  ['success', 'success-soft', TEXT],
  ['on-warning', 'warning', TEXT],
  ['primary', 'surface', UI],
  ['focus', 'surface', UI],
  ['focus', 'canvas', UI],
  ['control', 'surface', UI],
  // Den gula "agera som kund"-bannern har egen fokusfärg (on-warning).
  ['on-warning', 'warning', UI],
  ['line', 'subtle', 1.1],
  ['on-brand', 'brand', TEXT],
  ['on-brand-muted', 'brand', TEXT],
  // Avatarer: vita initialer på färgad cirkel.
  ...[1, 2, 3, 4, 5, 6].map((n): [string, string, number] => ['on-avatar', `avatar-${n}`, TEXT]),
  // Stegfärger: pricken och kortets vänsterkant ligger på kolumnen (subtle), kolumnens kant
  // mot bakgrunden (canvas), och kortets kant gränsar också till kortet (surface).
  ...['new', 'contacted', 'interview', 'offer', 'hired', 'rejected'].flatMap((s): [string, string, number][] => [
    [`stage-${s}`, 'subtle', UI],
    [`stage-${s}`, 'canvas', UI],
    [`stage-${s}`, 'surface', UI],
  ]),
]

describe('contrastRatio', () => {
  it('räknar som WCAG', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1)
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 1)
  })
})

describe.each([
  ['ljust läge', light],
  ['mörkt läge', dark],
])('%s', (_mode, palette) => {
  it('har ett mörkt läge definierat', () => {
    expect(darkBlock, 'index.css saknar [data-theme="dark"]').not.toBeNull()
  })

  it.each(pairs)('%s mot %s når minst %s:1', (fg, bg, min) => {
    expect(palette[fg], `token ${fg} saknas`).toBeDefined()
    expect(palette[bg], `token ${bg} saknas`).toBeDefined()
    expect(contrastRatio(palette[fg], palette[bg])).toBeGreaterThanOrEqual(min)
  })
})
