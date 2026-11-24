import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '@/lib/auth'
import { useCompany } from '@/lib/company'

const navClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'font-medium text-slate-900' : 'text-slate-600 hover:text-slate-900'

export default function AppLayout() {
  const { profile, signOut } = useAuth()
  const { company, isActingAs, stopActing } = useCompany()
  const isAdmin = profile?.role === 'admin'

  return (
    <div className="flex min-h-full flex-col">
      {isActingAs && company && (
        <div className="flex items-center justify-center gap-3 bg-amber-400 px-4 py-1.5 text-sm text-amber-950">
          <span>
            Du agerar som <strong>{company.name}</strong>. Allt du gör sparas hos kunden.
          </span>
          <button onClick={stopActing} className="rounded bg-amber-950/10 px-2 py-0.5 hover:bg-amber-950/20">
            Avsluta
          </button>
        </div>
      )}

      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
        <div className="flex items-center gap-6 text-sm">
          <span className="text-base font-semibold">Mini-ATS</span>
          {company && (
            <NavLink to="/" end className={navClass}>
              Översikt
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={navClass}>
              Administration
            </NavLink>
          )}
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-slate-600">
            {profile?.full_name ?? profile?.email}
            {isAdmin && (
              <span className="ml-2 rounded bg-slate-900 px-1.5 py-0.5 text-xs text-white">Admin</span>
            )}
          </span>
          <button
            onClick={() => {
              stopActing()
              signOut()
            }}
            className="text-slate-600 hover:text-slate-900">
            Logga ut
          </button>
        </div>
      </header>

      <main className="flex-1 p-6">
        <Outlet />
      </main>
    </div>
  )
}
