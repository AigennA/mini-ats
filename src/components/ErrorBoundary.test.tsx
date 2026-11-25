import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import ErrorBoundary from './ErrorBoundary'
import { axeViolations } from '@/test/axe'
import { t } from '@/i18n/sv'

function Broken(): never {
  throw new Error('trasig komponent')
}

describe('ErrorBoundary', () => {
  // React och vår egen loggning skriver felet till konsolen; håll testutskriften ren.
  beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}))
  afterEach(() => vi.restoreAllMocks())

  it('visar innehållet när inget går fel', () => {
    render(
      <ErrorBoundary>
        <p>Allt fungerar</p>
      </ErrorBoundary>,
    )
    expect(screen.getByText('Allt fungerar')).toBeInTheDocument()
  })

  it('visar en felsida i stället för en vit skärm, och har inga tillgänglighetsfel', async () => {
    const { container } = render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('heading', { name: t.crash.title })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: t.crash.reload })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: t.crash.home })).toHaveAttribute('href', '/')
    expect(await axeViolations(container)).toEqual([])
  })

  it('visar inte felets innehåll för användaren', () => {
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    )
    expect(screen.queryByText(/trasig komponent/)).not.toBeInTheDocument()
  })
})
