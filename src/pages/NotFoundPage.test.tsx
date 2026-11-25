import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import NotFoundPage from './NotFoundPage'
import { ThemeProvider } from '@/theme/theme'
import { axeViolations } from '@/test/axe'
import { t } from '@/i18n/sv'

describe('NotFoundPage', () => {
  it('säger att sidan saknas, leder till startsidan och har inga tillgänglighetsfel', async () => {
    const { container } = render(
      <ThemeProvider>
        <MemoryRouter initialEntries={['/finns-inte']}>
          <NotFoundPage />
        </MemoryRouter>
      </ThemeProvider>,
    )
    expect(screen.getByRole('heading', { level: 1, name: t.notFound.title })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: t.notFound.home })).toHaveAttribute('href', '/')
    expect(screen.getAllByRole('link', { name: t.notFound.home })).toHaveLength(1)
    expect(await axeViolations(container)).toEqual([])
  })
})
