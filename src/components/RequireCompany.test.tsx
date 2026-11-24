import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import RequireCompany from './RequireCompany'
import { renderWithProviders } from '@/test/render'
import { t } from '@/i18n/sv'

describe('RequireCompany', () => {
  it('visar sidan när ett företag är valt', () => {
    renderWithProviders(
      <RequireCompany>
        <p>Innehåll</p>
      </RequireCompany>,
    )
    expect(screen.getByText('Innehåll')).toBeInTheDocument()
  })

  it('visar ett fel med utloggning i stället för evig laddning när kundens företag saknas', async () => {
    const { user, auth } = renderWithProviders(
      <RequireCompany>
        <p>Innehåll</p>
      </RequireCompany>,
      { company: { company: null, status: 'missing' } },
    )
    expect(screen.getByRole('alert')).toHaveTextContent(t.app.companyMissing)
    await user.click(screen.getByRole('button', { name: t.nav.signOut }))
    expect(auth.signOut).toHaveBeenCalled()
  })
})
