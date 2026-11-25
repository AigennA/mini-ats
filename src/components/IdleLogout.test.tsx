import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen } from '@testing-library/react'
import IdleLogout from './IdleLogout'
import { renderWithProviders } from '@/test/render'
import { axeViolations } from '@/test/axe'
import { IDLE_TIMEOUT_MINUTES, IDLE_WARNING_SECONDS } from '@/config'
import { t } from '@/i18n/sv'

const TIMEOUT_MS = IDLE_TIMEOUT_MINUTES * 60_000
const WARNING_MS = IDLE_WARNING_SECONDS * 1_000
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms))

describe('IdleLogout', () => {
  beforeEach(() => vi.useFakeTimers({ now: 0 }))
  afterEach(() => vi.useRealTimers())

  it('visar ingenting så länge användaren är aktiv', () => {
    renderWithProviders(<IdleLogout />)
    advance(TIMEOUT_MS - WARNING_MS - 1_000)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('varnar, flyttar fokus till "fortsätt" och räknar ner', () => {
    renderWithProviders(<IdleLogout />)
    advance(TIMEOUT_MS - WARNING_MS)
    const dialog = screen.getByRole('alertdialog', { name: t.idle.title })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByRole('button', { name: t.idle.stay })).toHaveFocus()
    expect(screen.getByText(t.idle.countdown(IDLE_WARNING_SECONDS))).toBeInTheDocument()

    advance(10_000)
    expect(screen.getByText(t.idle.countdown(IDLE_WARNING_SECONDS - 10))).toBeInTheDocument()
  })

  it('stannar inloggad när man väljer det', () => {
    const { auth } = renderWithProviders(<IdleLogout />)
    advance(TIMEOUT_MS - WARNING_MS)
    fireEvent.click(screen.getByRole('button', { name: t.idle.stay }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    advance(WARNING_MS)
    expect(auth.signOut).not.toHaveBeenCalled()
  })

  it('Escape räknas som att stanna kvar', () => {
    renderWithProviders(<IdleLogout />)
    advance(TIMEOUT_MS - WARNING_MS)
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' })
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('loggar ut och lämnar kundläget när tiden är slut', () => {
    const { auth, company } = renderWithProviders(<IdleLogout />)
    advance(TIMEOUT_MS)
    expect(company.stopActing).toHaveBeenCalled()
    expect(auth.signOut).toHaveBeenCalledWith('idle')
  })

  it('kan logga ut direkt från varningen', () => {
    const { auth } = renderWithProviders(<IdleLogout />)
    advance(TIMEOUT_MS - WARNING_MS)
    fireEvent.click(screen.getByRole('button', { name: t.idle.signOut }))
    expect(auth.signOut).toHaveBeenCalledWith('user')
  })

  it('håller fokus i varningen med Tab', () => {
    renderWithProviders(<IdleLogout />)
    advance(TIMEOUT_MS - WARNING_MS)
    const stay = screen.getByRole('button', { name: t.idle.stay })
    const signOut = screen.getByRole('button', { name: t.idle.signOut })
    signOut.focus()
    fireEvent.keyDown(signOut, { key: 'Tab' })
    expect(stay).toHaveFocus()
    fireEvent.keyDown(stay, { key: 'Tab', shiftKey: true })
    expect(signOut).toHaveFocus()
  })

  it('har inga tillgänglighetsfel', async () => {
    const { container } = renderWithProviders(<IdleLogout />)
    advance(TIMEOUT_MS - WARNING_MS)
    vi.useRealTimers()
    expect(await axeViolations(container)).toEqual([])
  })
})
