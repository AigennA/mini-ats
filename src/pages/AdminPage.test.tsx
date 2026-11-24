import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import AdminPage from './AdminPage'
import { renderWithProviders } from '@/test/render'
import { axeViolations } from '@/test/axe'
import { COMPANY, createFakeRepositories } from '@/test/fakeRepositories'
import type { Profile } from '@/lib/types'
import { t } from '@/i18n/sv'

const a = t.admin
const ADMIN: Profile = { id: 'admin-1', role: 'admin', company_id: null, full_name: 'Ada Admin', email: 'ada@x.se' }

function setup() {
  const fake = createFakeRepositories({
    users: [
      {
        id: 'user-9',
        role: 'customer',
        company_id: COMPANY.id,
        full_name: 'Kim Kund',
        email: 'kim@testbolaget.se',
        created_at: '2026-11-24T10:00:00Z',
        company: { id: COMPANY.id, name: COMPANY.name },
      },
    ],
  })
  return renderWithProviders(<AdminPage />, {
    repos: fake.repos,
    profile: ADMIN,
    company: { company: null, status: 'none' },
  })
}

describe('AdminPage', () => {
  it('listar kunder och användare utan tillgänglighetsfel', async () => {
    const { container } = setup()
    expect(await screen.findByRole('button', { name: a.actAsLabel(COMPANY.name) })).toBeInTheDocument()
    expect(screen.getAllByText('kim@testbolaget.se').length).toBeGreaterThan(0)
    expect(await axeViolations(container)).toEqual([])
  })

  it('låter admin sätta ett nytt lösenord för en användare', async () => {
    const { user, repos } = setup()
    await user.click((await screen.findAllByRole('button', { name: a.setPasswordFor('Kim Kund') }))[0])

    const dialog = screen.getByRole('dialog', { name: a.setPasswordTitle })
    expect(dialog).toHaveTextContent('kim@testbolaget.se')
    await user.type(within(dialog).getByLabelText(a.newPassword), 'ettnyttlosen')
    await user.click(within(dialog).getByRole('button', { name: a.setPassword }))

    expect(repos.admin.setPassword).toHaveBeenCalledWith('user-9', 'ettnyttlosen')
    expect(await within(dialog).findByRole('status')).toHaveTextContent(a.passwordSet('kim@testbolaget.se'))
  })
})
