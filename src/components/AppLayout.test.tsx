import { describe, expect, it } from 'vitest'
import { createEvent, fireEvent, screen, within } from '@testing-library/react'
import AppLayout from './AppLayout'
import { renderWithProviders } from '@/test/render'
import { COMPANY } from '@/test/fakeRepositories'
import { t } from '@/i18n/sv'

describe('AppLayout', () => {
  it('har en hopplänk till huvudinnehållet som första fokuserbara element', async () => {
    const { user } = renderWithProviders(<AppLayout />)
    await user.tab()
    const skip = screen.getByRole('link', { name: t.app.skipToContent })
    expect(skip).toHaveFocus()
    expect(skip).toHaveAttribute('href', '#main')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main')
  })

  it('har integritet, cookies och kontakt i sidfoten', () => {
    renderWithProviders(<AppLayout />)
    const footer = screen.getByRole('contentinfo')
    expect(within(footer).getByRole('link', { name: t.privacy.link })).toHaveAttribute('href', '/integritet')
    expect(within(footer).getByRole('link', { name: t.privacy.cookiesLink })).toHaveAttribute(
      'href',
      '/integritet#cookies',
    )
    // En egen sida i stället för mailto:, som inte gör något utan inställt e-postprogram.
    expect(within(footer).getByRole('link', { name: t.contact.link })).toHaveAttribute('href', '/kontakt')
  })

  it('mobilmenyns knapp anger om menyn är öppen', async () => {
    const { user } = renderWithProviders(<AppLayout />)
    const toggle = screen.getByRole('button', { name: t.nav.menu })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
  })

  it('en fil som släpps utanför CV-ytan öppnas inte av webbläsaren (man lämnar inte appen)', () => {
    renderWithProviders(<AppLayout />)
    const files = { files: [new File(['x'], 'cv.pdf', { type: 'application/pdf' })], types: ['Files'] }
    const over = createEvent.dragOver(screen.getByRole('main'), { dataTransfer: files })
    const drop = createEvent.drop(screen.getByRole('main'), { dataTransfer: files })
    fireEvent(screen.getByRole('main'), over)
    fireEvent(screen.getByRole('main'), drop)
    expect(over.defaultPrevented).toBe(true)
    expect(drop.defaultPrevented).toBe(true)
  })

  it('visar tydligt vem som är inloggad: namn, roll och företag', () => {
    renderWithProviders(<AppLayout />)
    const banner = screen.getByRole('banner')
    const who = within(banner).getAllByRole('group', { name: t.nav.signedInAs })[0]
    expect(who).toHaveTextContent('Kim Kund')
    expect(who).toHaveTextContent(t.nav.roleAndCompany(t.roles.customer, COMPANY.name))
  })

  it('visar admin utan företag med bara rollen', () => {
    renderWithProviders(<AppLayout />, {
      profile: { id: 'admin-1', role: 'admin', company_id: null, full_name: 'Ada Admin', email: 'ada@x.se' },
      company: { company: null, status: 'none' },
    })
    const who = within(screen.getByRole('banner')).getAllByRole('group', { name: t.nav.signedInAs })[0]
    expect(who).toHaveTextContent('Ada Admin')
    expect(who).toHaveTextContent(t.roles.admin)
  })

  it('logga ut är en tydlig knapp och lämnar kundläget', async () => {
    const { user, auth, company } = renderWithProviders(<AppLayout />)
    const banner = screen.getByRole('banner')
    await user.click(within(banner).getAllByRole('button', { name: t.nav.signOut })[0])
    expect(company.stopActing).toHaveBeenCalled()
    expect(auth.signOut).toHaveBeenCalled()
  })

  it('visar bannern när en admin agerar som kund och kan avsluta', async () => {
    const { user, company } = renderWithProviders(<AppLayout />, {
      profile: { id: 'admin-1', role: 'admin', company_id: null, full_name: 'Ada Admin', email: 'ada@x.se' },
      company: { isActingAs: true },
    })
    expect(screen.getByRole('region', { name: t.actingAs.prefix })).toHaveTextContent(COMPANY.name)
    await user.click(screen.getByRole('button', { name: t.actingAs.stop }))
    expect(company.stopActing).toHaveBeenCalled()
  })
})
