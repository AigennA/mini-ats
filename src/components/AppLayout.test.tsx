import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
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
