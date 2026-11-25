import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import Logo from './Logo'
import { ContactLink } from './ContactLink'
import { t } from '@/i18n/sv'
import { ROUTES } from '@/config'
import { useAuth } from '@/lib/auth'
import { useCompany } from '@/lib/company'
import ThemeSwitcher from '@/theme/ThemeSwitcher'
import ErrorBoundary from './ErrorBoundary'
import IdleLogout from './IdleLogout'
import OfflineBanner from './OfflineBanner'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `block rounded-md px-3 py-2 sm:px-0 sm:py-1 ${
    isActive
      ? 'font-medium text-fg underline decoration-primary decoration-2 underline-offset-8'
      : 'text-fg-muted hover:text-fg'
  }`

export default function AppLayout() {
  const { profile, signOut } = useAuth()
  const { company, isActingAs, stopActing } = useCompany()
  const isAdmin = profile?.role === 'admin'
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const [lastPath, setLastPath] = useState(location.pathname)

  // Stäng mobilmenyn när man byter sida.
  if (location.pathname !== lastPath) {
    setLastPath(location.pathname)
    setMenuOpen(false)
  }

  const onSignOut = () => {
    stopActing()
    signOut()
  }

  const links = (
    <>
      {company && (
        <>
          <NavLink to={ROUTES.board} className={navClass}>
            {t.nav.board}
          </NavLink>
          <NavLink to={ROUTES.candidates} className={navClass}>
            {t.nav.candidates}
          </NavLink>
          <NavLink to={ROUTES.jobs} className={navClass}>
            {t.nav.jobs}
          </NavLink>
        </>
      )}
      {isAdmin && (
        <NavLink to={ROUTES.admin} className={navClass}>
          {t.nav.admin}
        </NavLink>
      )}
    </>
  )

  const userLabel = (
    <>
      {profile?.full_name ?? profile?.email}
      {isAdmin && (
        <span className="ml-2 rounded bg-primary px-1.5 py-0.5 text-xs text-on-primary">{t.nav.adminBadge}</span>
      )}
    </>
  )

  return (
    // Sidhuvudet ligger fast och bara innehållet scrollar, så att sidor (som tavlan) kan fylla
    // exakt den höjd som blir över, oavsett om "agera som kund"-bannern visas.
    <div className="flex h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-on-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t.app.skipToContent}
      </a>

      <IdleLogout />
      <OfflineBanner />

      {isActingAs && company && (
        <section
          aria-label={t.actingAs.prefix}
          className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-warning px-4 py-2 text-center text-sm text-on-warning"
        >
          <span>
            {t.actingAs.prefix} <strong>{company.name}</strong>
            <span className="hidden sm:inline">. {t.actingAs.detail}</span>
          </span>
          <button
            type="button"
            onClick={stopActing}
            className="min-h-8 rounded border border-on-warning px-2 hover:bg-on-warning/10 focus-visible:outline-on-warning"
          >
            {t.actingAs.stop}
          </button>
        </section>
      )}

      <header className="border-b border-line bg-surface">
        <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-6 text-sm">
            <Link to="/" className="rounded-md">
              <Logo />
            </Link>
            <nav aria-label={t.nav.main} className="hidden items-center gap-6 sm:flex">
              {links}
            </nav>
          </div>

          <div className="hidden items-center gap-4 text-sm sm:flex">
            <ThemeSwitcher />
            <span className="truncate text-fg-muted">{userLabel}</span>
            <button type="button" onClick={onSignOut} className="shrink-0 text-fg-muted hover:text-fg">
              {t.nav.signOut}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={t.nav.menu}
            className="rounded-md p-2 text-fg hover:bg-subtle sm:hidden"
          >
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              {menuOpen ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M3 6h14M3 10h14M3 14h14" />}
            </svg>
          </button>
        </div>

        <div id="mobile-menu" hidden={!menuOpen} className="border-t border-line px-2 py-2 text-sm sm:hidden">
          <nav aria-label={t.nav.main}>{links}</nav>
          <div className="mt-2 border-t border-line px-3 pt-3 pb-1">
            <p className="truncate text-fg-muted">{userLabel}</p>
            <div className="mt-3">
              <ThemeSwitcher />
            </div>
            <button type="button" onClick={onSignOut} className="mt-3 text-fg-muted hover:text-fg">
              {t.nav.signOut}
            </button>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="flex min-h-0 flex-1 flex-col overflow-y-auto outline-none">
        <div className="flex flex-1 flex-col p-4 sm:p-6">
          {/* Nyckeln gör att ett fel på en sida försvinner när man byter sida; menyn finns kvar. */}
          <ErrorBoundary key={location.pathname}>
            <Outlet />
          </ErrorBoundary>
        </div>

        <footer className="flex flex-wrap gap-x-5 gap-y-1 border-t border-line px-4 py-3 text-sm sm:px-6">
          <Link to={ROUTES.privacy} className="text-fg-muted underline underline-offset-2 hover:text-fg">
            {t.privacy.link}
          </Link>
          <Link to={`${ROUTES.privacy}#cookies`} className="text-fg-muted underline underline-offset-2 hover:text-fg">
            {t.privacy.cookiesLink}
          </Link>
          <ContactLink />
        </footer>
      </main>
    </div>
  )
}
