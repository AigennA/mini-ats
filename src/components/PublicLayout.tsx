import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { t } from '@/i18n/sv'
import Logo from './Logo'
import ThemeSwitcher from '@/theme/ThemeSwitcher'

// Ram för offentliga sidor (integritet, kontakt) som kan läsas utan inloggning.
export default function PublicLayout({ children, showBack = true }: { children: ReactNode; showBack?: boolean }) {
  return (
    <div className="min-h-full">
      <header className="flex items-center justify-between gap-4 border-b border-line bg-surface px-4 py-3 sm:px-6">
        <Link to="/" className="rounded-md">
          <Logo />
        </Link>
        <ThemeSwitcher />
      </header>
      <main className="mx-auto max-w-2xl space-y-8 px-4 py-8 sm:px-6">
        {children}
        {showBack && (
          <p>
            <Link to="/" className="underline underline-offset-2">
              {t.privacy.back}
            </Link>
          </p>
        )}
      </main>
    </div>
  )
}
