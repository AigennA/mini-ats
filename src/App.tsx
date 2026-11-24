import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ROUTES } from '@/config'
import { supabase } from '@/lib/supabase'
import { AuthProvider, useAuth } from '@/lib/auth'
import { CompanyProvider, useCompany } from '@/lib/company'
import { RepositoriesProvider } from '@/data/RepositoriesContext'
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
    <RepositoriesProvider value={repositories}>
      <AuthProvider>
        <CompanyProvider>
          <BrowserRouter>
            <Routes>
              <Route path={ROUTES.login} element={<LoginPage />} />
              <Route
                element={
                  <RequireAuth>
                    <AppLayout />
                  </RequireAuth>
                }
              >
                <Route path="/" element={<Home />} />
                <Route
                  path={ROUTES.board}
                  element={
                    <RequireCompany>
                      <BoardPage />
                    </RequireCompany>
                  }
                />
                <Route
                  path={ROUTES.candidates}
                  element={
                    <RequireCompany>
                      <CandidatesPage />
                    </RequireCompany>
                  }
                />
                <Route
                  path={ROUTES.jobs}
                  element={
                    <RequireCompany>
                      <JobsPage />
                    </RequireCompany>
                  }
                />
                <Route
                  path={ROUTES.admin}
                  element={
                    <RequireAdmin>
                      <AdminPage />
                    </RequireAdmin>
                  }
                />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </CompanyProvider>
      </AuthProvider>
    </RepositoriesProvider>
  )
}
