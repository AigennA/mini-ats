import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import PrivacyPage from './PrivacyPage'
import { ThemeProvider } from '@/theme/theme'
import { axeViolations } from '@/test/axe'
import { RETENTION_MONTHS } from '@/config'
import { t } from '@/i18n/sv'

const renderPage = () =>
  render(
    <ThemeProvider>
      <MemoryRouter>
        <PrivacyPage />
      </MemoryRouter>
    </ThemeProvider>,
  )

describe('PrivacyPage', () => {
  it('beskriver behandlingen och har inga tillgänglighetsfel', async () => {
    const { container } = renderPage()
    expect(screen.getByRole('heading', { level: 1, name: t.privacy.title })).toBeInTheDocument()
    for (const section of t.privacy.sections) {
      expect(screen.getByRole('heading', { level: 2, name: section.heading })).toBeInTheDocument()
    }
    expect(await axeViolations(container)).toEqual([])
  })

  it('listar allt som sparas i webbläsaren under en länkbar rubrik', () => {
    renderPage()
    const heading = screen.getByRole('heading', { level: 2, name: t.privacy.cookies.heading })
    expect(heading.closest('section')).toHaveAttribute('id', 'cookies')
    for (const item of t.privacy.cookies.items) expect(screen.getByText(item.purpose)).toBeInTheDocument()
  })

  it('anger lagringstiden från inställningarna', () => {
    renderPage()
    expect(screen.getByText(new RegExp(`${RETENTION_MONTHS} månader`))).toBeInTheDocument()
  })
})
