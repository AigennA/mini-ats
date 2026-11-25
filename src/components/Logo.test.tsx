import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Logo from './Logo'
import LoginPage from '@/pages/LoginPage'
import { AuthContext } from '@/lib/auth'
import { ThemeProvider } from '@/theme/theme'

const mark = (container: HTMLElement) => container.querySelector('svg')!
const name = () => screen.getByText('Mini-')

describe('Logo', () => {
  it('är normalstor i menyn', () => {
    const { container } = render(<Logo />)
    expect(mark(container)).toHaveClass('h-7', 'w-7')
    expect(name()).toHaveClass('text-lg')
  })

  it('är större i lg-storlek och växer på stora skärmar', () => {
    const { container } = render(<Logo size="lg" />)
    expect(mark(container)).toHaveClass('h-9', 'w-9', 'lg:h-10', 'lg:w-10')
    expect(name()).toHaveClass('text-2xl', 'lg:text-3xl')
  })

  it('används i lg-storlek på inloggningssidan', () => {
    render(
      <ThemeProvider>
        <AuthContext.Provider value={{ session: null, profile: null, loading: false, signOut: async () => {} }}>
          <MemoryRouter>
            <LoginPage />
          </MemoryRouter>
        </AuthContext.Provider>
      </ThemeProvider>,
    )
    expect(name()).toHaveClass('text-2xl')
  })
})
