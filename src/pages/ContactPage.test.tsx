import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import ContactPage from './ContactPage'
import { ThemeProvider } from '@/theme/theme'
import { axeViolations } from '@/test/axe'
import { t } from '@/i18n/sv'

const renderPage = () =>
  render(
    <ThemeProvider>
      <MemoryRouter>
        <ContactPage />
      </MemoryRouter>
    </ThemeProvider>,
  )

describe('ContactPage', () => {
  it('visar adressen utan att kräva ett e-postprogram och har inga tillgänglighetsfel', async () => {
    const { container } = renderPage()
    expect(screen.getByRole('heading', { level: 1, name: t.contact.heading })).toBeInTheDocument()
    expect(screen.getByText(t.contact.placeholderEmail)).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('kopierar adressen och bekräftar det för skärmläsare', async () => {
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText')
    renderPage()
    await user.click(screen.getByRole('button', { name: t.contact.copy }))
    expect(writeText).toHaveBeenCalledWith(t.contact.placeholderEmail)
    expect(await screen.findByRole('status')).toHaveTextContent(t.contact.copied)
  })
})
