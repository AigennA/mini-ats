import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import Logo from './Logo'
import Avatar from './Avatar'
import { Button } from './ui'
import { ContactLink } from './ContactLink'
import { t } from '@/i18n/sv'
import { ROUTES } from '@/config'
import { useAuth } from '@/lib/auth'
import { useCompany } from '@/lib/company'
import ThemeSwitcher from '@/theme/ThemeSwitcher'
import ErrorBoundary from './ErrorBoundary'
import IdleLogout from './IdleLogout'
import OfflineBanner from './OfflineBanner'

// Menytexten har full kontrast; den aktiva sidan har primärfärg och understrykning (inte bara färg).
const navClass = ({ isActive }: { isActive: boolean }) =>
  `block rounded-md px-3 py-2 font-medium lg:px-0 lg:py-1 ${
    isActive
      ? 'text-primary underline decoration-primary decoration-2 underline-offset-8'
      : 'text-fg hover:text-primary'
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

  // En fil som släpps utanför CV-ytan (spec 002) ska inte öppnas av webbläsaren, för då lämnar
  // man appen. CV-ytan hanterar sina egna släpp innan händelsen når hit.
  useEffect(() => {
    const ignoreFiles = (e: DragEvent) => {
      if (Array.from(e.dataTransfer?.types ?? []).includes('Files')) e.preventDefault()
    }
    window.addEventListener('dragover', ignoreFiles)
    window.addEventListener('drop', ignoreFiles)
    return () => {
      window.removeEventListener('dragover', ignoreFiles)
      window.removeEventListener('drop', ignoreFiles)
    }
  }, [])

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

  const displayName = profile?.full_name ?? profile?.email ?? ''
  const role = profile ? t.roles[profile.role] : ''
  // Vem är inloggad, i vilken roll och för vilket företag (för admin: det kunden agerar som).
  const userLabel = (
    <div role="group" aria-label={t.nav.signedInAs} className="flex min-w-0 items-center gap-2">
      <Avatar name={displayName} />
      <span className="min-w-0 leading-tight">
        <span className="flex items-center gap-1.5">
          <span className="truncate font-semibold text-fg">{displayName}</span>
          {isAdmin && (
            <span className="rounded bg-primary px-1.5 py-0.5 text-xs text-on-primary">{t.nav.adminBadge}</span>
          )}
        </span>
        <span className="block truncate text-xs text-fg-muted">
          {company ? t.nav.roleAndCompany(role, company.name) : role}
        </span>
      </span>
    </div>
  )

  const signOutButton = (
    <Button onClick={onSignOut} className="shrink-0 gap-1.5">
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path d="M8 4H5a1 1 0 00-1 1v10a1 1 0 001 1h3M13 14l4-4-4-4M17 10H8" />
      </svg>
      {t.nav.signOut}
    </Button>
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
            <nav aria-label={t.nav.main} className="hidden items-center gap-6 lg:flex">
              {links}
            </nav>
          </div>

          <div className="hidden items-center gap-4 text-sm lg:flex">
            <ThemeSwitcher />
            {userLabel}
            {signOutButton}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={t.nav.menu}
            className="rounded-md p-2 text-fg hover:bg-subtle lg:hidden"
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

        <div id="mobile-menu" hidden={!menuOpen} className="border-t border-line px-2 py-2 text-sm lg:hidden">
          <nav aria-label={t.nav.main}>{links}</nav>
          <div className="mt-2 border-t border-line px-3 pt-3 pb-1">
            {userLabel}
            <div className="mt-3">
              <ThemeSwitcher />
            </div>
            <div className="mt-3">{signOutButton}</div>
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
