import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import LoginPage from './LoginPage'
import { AuthContext } from '@/lib/auth'
import { ThemeProvider } from '@/theme/theme'
import { axeViolations } from '@/test/axe'
import { t } from '@/i18n/sv'

const renderPage = () =>
  render(
    <ThemeProvider>
      <AuthContext.Provider value={{ session: null, profile: null, loading: false, signOut: vi.fn() }}>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthContext.Provider>
    </ThemeProvider>,
  )

describe('LoginPage', () => {
  it('har en tydlig rubrik, etiketter och inga tillgänglighetsfel', async () => {
    const { container } = renderPage()
    expect(screen.getByRole('heading', { level: 1, name: t.login.title })).toBeInTheDocument()
    expect(screen.getByLabelText(t.login.email)).toHaveAttribute('autocomplete', 'email')
    expect(screen.getByLabelText(t.login.password)).toHaveAttribute('autocomplete', 'current-password')
    expect(screen.getByRole('link', { name: t.privacy.link })).toHaveAttribute('href', '/integritet')
    expect(await axeViolations(container)).toEqual([])
  })

  it('berättar vad tjänsten gör för den som inte loggat in förut', () => {
    renderPage()
    expect(screen.getByText(t.login.tagline)).toBeInTheDocument()
    for (const feature of t.login.features) expect(screen.getByText(feature)).toBeInTheDocument()
  })
})
