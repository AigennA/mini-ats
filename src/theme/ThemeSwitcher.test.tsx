import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ThemeSwitcher from './ThemeSwitcher'
import { ThemeProvider } from './theme'
import { axeViolations } from '@/test/axe'
import { THEME_STORAGE_KEY } from '@/config'
import { t } from '@/i18n/sv'

function mockSystemDark(dark: boolean) {
  const listeners = new Set<(e: { matches: boolean }) => void>()
  const mql = {
    matches: dark,
    addEventListener: (_: string, l: (e: { matches: boolean }) => void) => listeners.add(l),
    removeEventListener: (_: string, l: (e: { matches: boolean }) => void) => listeners.delete(l),
  }
  window.matchMedia = vi.fn(() => mql) as unknown as typeof window.matchMedia
  return (next: boolean) => {
    mql.matches = next
    listeners.forEach((l) => l({ matches: next }))
  }
}

const renderSwitcher = () =>
  render(
    <ThemeProvider>
      <ThemeSwitcher />
    </ThemeProvider>,
  )

beforeEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
})

describe('ThemeSwitcher', () => {
  it('följer systemet som standard och har inga tillgänglighetsfel', async () => {
    mockSystemDark(true)
    const { container } = renderSwitcher()
    expect(screen.getByRole('button', { name: t.theme.system })).toHaveAttribute('aria-pressed', 'true')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(await axeViolations(container)).toEqual([])
  })

  it('byter läge när systemet ändras', async () => {
    const setSystemDark = mockSystemDark(false)
    renderSwitcher()
    expect(document.documentElement.dataset.theme).toBe('light')
    setSystemDark(true)
    await vi.waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'))
  })

  it('kan väljas manuellt och kommer ihåg valet', async () => {
    mockSystemDark(false)
    const user = userEvent.setup()
    renderSwitcher()
    await user.click(screen.getByRole('button', { name: t.theme.dark }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(screen.getByRole('button', { name: t.theme.dark })).toHaveAttribute('aria-pressed', 'true')
  })

  it('läser ett sparat val', () => {
    mockSystemDark(true)
    localStorage.setItem(THEME_STORAGE_KEY, 'light')
    renderSwitcher()
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(screen.getByRole('button', { name: t.theme.light })).toHaveAttribute('aria-pressed', 'true')
  })

  it('har en kompakt storlek som ändå uppfyller minsta träffyta 24 px (WCAG 2.5.8)', () => {
    mockSystemDark(false)
    render(
      <ThemeProvider>
        <ThemeSwitcher size="sm" />
      </ThemeProvider>,
    )
    for (const button of screen.getAllByRole('button')) expect(button).toHaveClass('h-6', 'w-6')
  })

  it('är normalstor som standard', () => {
    mockSystemDark(false)
    renderSwitcher()
    for (const button of screen.getAllByRole('button')) expect(button).toHaveClass('h-8', 'w-8')
  })

  it('ignorerar ett ogiltigt sparat värde', () => {
    mockSystemDark(false)
    localStorage.setItem(THEME_STORAGE_KEY, 'neon')
    renderSwitcher()
    expect(screen.getByRole('button', { name: t.theme.system })).toHaveAttribute('aria-pressed', 'true')
  })
})
