import type { ReactElement } from 'react'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { vi } from 'vitest'
import type { Session } from '@supabase/supabase-js'
import { AuthContext, type AuthState } from '@/lib/auth'
import { CompanyContext, type CompanyState } from '@/lib/company'
import { RepositoriesProvider } from '@/data/RepositoriesContext'
import { ThemeProvider } from '@/theme/theme'
import type { Repositories } from '@/data/repositories'
import type { Profile } from '@/lib/types'
import { COMPANY, createFakeRepositories } from './fakeRepositories'

export const CUSTOMER: Profile = {
  id: 'user-1',
  role: 'customer',
  company_id: COMPANY.id,
  full_name: 'Kim Kund',
  email: 'kim@testbolaget.se',
}

// Visar aktuell adress så att tester kan kontrollera query-parametrar.
function LocationProbe() {
  const location = useLocation()
  return (
    <span hidden data-testid="location">
      {location.pathname + location.search}
    </span>
  )
}

type Options = {
  repos?: Repositories
  profile?: Profile
  company?: Partial<CompanyState>
  route?: string
  path?: string
}

export function renderWithProviders(ui: ReactElement, options: Options = {}) {
  const repos = options.repos ?? createFakeRepositories().repos
  const auth: AuthState = {
    session: { user: { id: (options.profile ?? CUSTOMER).id } } as Session,
    profile: options.profile ?? CUSTOMER,
    loading: false,
    signOut: vi.fn(async () => {}),
  }
  const company: CompanyState = {
    company: COMPANY,
    status: 'ready',
    isActingAs: false,
    actAs: vi.fn(),
    stopActing: vi.fn(),
    ...options.company,
  }

  const user = userEvent.setup()
  const result = render(
    <ThemeProvider>
      <AuthContext.Provider value={auth}>
        <CompanyContext.Provider value={company}>
          <RepositoriesProvider value={repos}>
            <MemoryRouter initialEntries={[options.route ?? '/']}>
              <Routes>
                <Route path={options.path ?? '*'} element={ui} />
              </Routes>
              <LocationProbe />
            </MemoryRouter>
          </RepositoriesProvider>
        </CompanyContext.Provider>
      </AuthContext.Provider>
    </ThemeProvider>,
  )
  return { ...result, user, repos, auth, company }
}
