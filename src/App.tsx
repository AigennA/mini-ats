import type { ReactElement } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ROUTES } from '@/config'
import { supabase } from '@/lib/supabase'
import { AuthProvider, useAuth } from '@/lib/auth'
import { CompanyProvider, useCompany } from '@/lib/company'
import { RepositoriesProvider } from '@/data/RepositoriesContext'
import { ThemeProvider } from '@/theme/theme'
import { createSupabaseRepositories } from '@/data/supabaseRepositories'
import RequireAuth from '@/components/RequireAuth'
import RequireAdmin from '@/components/RequireAdmin'
import RequireCompany from '@/components/RequireCompany'
import AppLayout from '@/components/AppLayout'
import LoginPage from '@/pages/LoginPage'
import AdminPage from '@/pages/AdminPage'
import JobsPage from '@/pages/JobsPage'
import CandidatesPage from '@/pages/CandidatesPage'
import BoardPage from '@/pages/BoardPage'
import PrivacyPage from '@/pages/PrivacyPage'
import ContactPage from '@/pages/ContactPage'
import NotFoundPage from '@/pages/NotFoundPage'
import ErrorBoundary from '@/components/ErrorBoundary'

const repositories = createSupabaseRepositories(supabase)

// Startsidan: admin utan valt företag hamnar i administrationen, alla andra på tavlan.
function Home() {
  const { profile } = useAuth()
  const { company } = useCompany()
  const target = profile?.role === 'admin' && !company ? ROUTES.admin : ROUTES.board
  return <Navigate to={target} replace />
}

export default function App() {
  return (
    <ThemeProvider>
      <ErrorBoundary>
        <RepositoriesProvider value={repositories}>
          <AuthProvider>
            <CompanyProvider>
              <BrowserRouter>
                <AppRoutes />
              </BrowserRouter>
            </CompanyProvider>
          </AuthProvider>
        </RepositoriesProvider>
      </ErrorBoundary>
    </ThemeProvider>
  )
}

const withCompany = (page: ReactElement) => <RequireCompany>{page}</RequireCompany>

function AppRoutes() {
  return (
    <Routes>
      <Route path={ROUTES.login} element={<LoginPage />} />
      <Route path={ROUTES.privacy} element={<PrivacyPage />} />
      <Route path={ROUTES.contact} element={<ContactPage />} />
      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<Home />} />
        <Route path={ROUTES.board} element={withCompany(<BoardPage />)} />
        <Route path={ROUTES.candidates} element={withCompany(<CandidatesPage />)} />
        <Route path={ROUTES.jobs} element={withCompany(<JobsPage />)} />
        <Route
          path={ROUTES.admin}
          element={
            <RequireAdmin>
              <AdminPage />
            </RequireAdmin>
          }
        />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
