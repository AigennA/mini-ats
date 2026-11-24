import { Link } from 'react-router-dom'
import { t } from '@/i18n/sv'
import Logo from '@/components/Logo'
import ThemeSwitcher from '@/theme/ThemeSwitcher'

const p = t.privacy

// Offentlig sida (kräver ingen inloggning), så att även kandidater kan läsa den.
export default function PrivacyPage() {
  return (
    <div className="min-h-full">
      <header className="flex items-center justify-between gap-4 border-b border-line bg-surface px-4 py-3 sm:px-6">
        <Link to="/" className="rounded-md">
          <Logo />
        </Link>
        <ThemeSwitcher />
      </header>

      <main className="mx-auto max-w-2xl space-y-8 px-4 py-8 sm:px-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold">{p.title}</h1>
          <p className="text-sm text-fg-muted">{p.updated}</p>
          <p className="rounded-md border border-line bg-subtle px-3 py-2 text-sm">{p.draftNote}</p>
        </div>

        {p.sections.map((section) => (
          <section key={section.heading} className="space-y-2">
            <h2 className="text-lg font-medium">{section.heading}</h2>
            {section.body.map((paragraph) => (
              <p key={paragraph} className="leading-relaxed">
                {paragraph}
              </p>
            ))}
          </section>
        ))}

        <p>
          <Link to="/" className="underline underline-offset-2">
            {p.back}
          </Link>
        </p>
      </main>
    </div>
  )
}
