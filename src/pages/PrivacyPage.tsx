import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { t } from '@/i18n/sv'
import Logo from '@/components/Logo'
import { ContactEmail } from '@/components/ContactLink'
import ThemeSwitcher from '@/theme/ThemeSwitcher'

const p = t.privacy

// Offentlig sida (kräver ingen inloggning), så att även kandidater kan läsa den.
export default function PrivacyPage() {
  // Länkar som /integritet#cookies ska hamna på rätt rubrik; routern scrollar inte dit själv.
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])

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

        {/* id="cookies" så att sidfotens länk "Cookies" hoppar hit. */}
        <section id="cookies" className="scroll-mt-6 space-y-3">
          <h2 className="text-lg font-medium">{p.cookies.heading}</h2>
          <p className="leading-relaxed">{p.cookies.intro}</p>
          <div className="overflow-x-auto rounded-xl border border-line bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-subtle text-xs font-semibold text-fg-muted">
                <tr>
                  <th scope="col" className="px-3 py-2">
                    {p.cookies.columns.name}
                  </th>
                  <th scope="col" className="px-3 py-2">
                    {p.cookies.columns.purpose}
                  </th>
                  <th scope="col" className="px-3 py-2">
                    {p.cookies.columns.duration}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {p.cookies.items.map((item) => (
                  <tr key={item.name}>
                    <td className="px-3 py-2 font-mono text-xs">{item.name}</td>
                    <td className="px-3 py-2">{item.purpose}</td>
                    <td className="px-3 py-2">{item.duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-medium">{t.contact.heading}</h2>
          <p className="leading-relaxed">
            {t.contact.body} <ContactEmail />
          </p>
        </section>

        <p>
          <Link to="/" className="underline underline-offset-2">
            {p.back}
          </Link>
        </p>
      </main>
    </div>
  )
}
