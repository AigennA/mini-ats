import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from '@/lib/auth'
import { CompanyProvider, useCompany } from '@/lib/company'
import RequireAuth from '@/components/RequireAuth'
import RequireAdmin from '@/components/RequireAdmin'
import AppLayout from '@/components/AppLayout'
import LoginPage from '@/pages/LoginPage'
import AdminPage from '@/pages/AdminPage'

function Home() {
  const { profile } = useAuth()
  const { company } = useCompany()

  // En admin som inte agerar som någon kund har inget eget företag att visa.
  if (profile?.role === 'admin' && !company) return <Navigate to="/admin" replace />

  return <h1 className="text-xl font-semibold">{company?.name ?? 'Välkommen'}</h1>
}

export default function App() {
  return (
    <AuthProvider>
      <CompanyProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              element={
                <RequireAuth>
                  <AppLayout />
                </RequireAuth>
              }
            >
              <Route path="/" element={<Home />} />
              <Route
                path="/admin"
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
  )
}
