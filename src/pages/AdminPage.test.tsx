import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import AdminPage from './AdminPage'
import { renderWithProviders } from '@/test/render'
import { axeViolations } from '@/test/axe'
import { COMPANY, createFakeRepositories, makeJob } from '@/test/fakeRepositories'
import type { Profile, ProfileWithCompany } from '@/lib/types'
import { t } from '@/i18n/sv'

const a = t.admin
const ADMIN: Profile = { id: 'admin-1', role: 'admin', company_id: null, full_name: 'Ada Admin', email: 'ada@x.se' }

const user = (overrides: Partial<ProfileWithCompany>): ProfileWithCompany => ({
  id: 'user-9',
  role: 'customer',
  company_id: COMPANY.id,
  full_name: 'Kim Kund',
  email: 'kim@testbolaget.se',
  created_at: '2026-11-24T10:00:00Z',
  company: { id: COMPANY.id, name: COMPANY.name },
  ...overrides,
})

function setup() {
  const fake = createFakeRepositories({
    jobs: [makeJob({ company_id: COMPANY.id })],
    users: [
      user({}),
      user({ id: 'admin-2', role: 'admin', company_id: null, company: null, full_name: null, email: 'ops@x.se' }),
    ],
  })
  return renderWithProviders(<AdminPage />, {
    repos: fake.repos,
    profile: ADMIN,
    company: { company: null, status: 'none' },
  })
}

describe('AdminPage', () => {
  it('visar kunder med nyckeltal och användare utan tillgänglighetsfel', async () => {
    const { container } = setup()
    const card = (await screen.findByRole('heading', { name: COMPANY.name })).closest('li')!
    expect(card).toHaveTextContent(a.companyStats(1, 1, 0))
    expect(within(card).getByRole('button', { name: a.actAsLabel(COMPANY.name) })).toBeInTheDocument()
    expect(screen.getAllByText('kim@testbolaget.se').length).toBeGreaterThan(0)
    expect(await axeViolations(container)).toEqual([])
  })

  it('öppnar formuläret för nytt konto i en panel', async () => {
    const { user: u } = setup()
    await u.click(await screen.findByRole('button', { name: a.createButton }))
    expect(screen.getByRole('dialog', { name: a.createTitle })).toBeInTheDocument()
  })

  it('lägger till användare direkt från ett kundkort', async () => {
    const { user: u } = setup()
    const card = (await screen.findByRole('heading', { name: COMPANY.name })).closest('li')!
    await u.click(within(card).getByRole('button', { name: a.addUserTo(COMPANY.name) }))
    const dialog = screen.getByRole('dialog', { name: a.createTitle })
    expect(within(dialog).getByLabelText(a.create.company)).toHaveValue(COMPANY.id)
  })

  it('kallar kolumnen för företag Företag, så att den inte blandas ihop med rollen Kund', async () => {
    setup()
    expect(await screen.findByRole('columnheader', { name: a.columns.company })).toHaveTextContent('Företag')
  })

  it('söker bland användare och filtrerar på roll', async () => {
    const { user: u } = setup()
    await screen.findAllByText('kim@testbolaget.se')
    await u.selectOptions(screen.getByLabelText(a.roleFilter), 'admin')
    expect(screen.queryAllByText('kim@testbolaget.se')).toHaveLength(0)
    expect(screen.getAllByText('ops@x.se').length).toBeGreaterThan(0)

    await u.selectOptions(screen.getByLabelText(a.roleFilter), 'all')
    await u.type(screen.getByLabelText(a.searchUsers), 'kim')
    expect(screen.queryAllByText('ops@x.se')).toHaveLength(0)
  })

  it('erbjuder inte nytt lösenord för andra admins, bara för kunder och en själv', async () => {
    setup()
    await screen.findAllByText('ops@x.se')
    expect(screen.queryAllByRole('button', { name: a.setPasswordFor('ops@x.se') })).toHaveLength(0)
    expect(screen.getAllByRole('button', { name: a.setPasswordFor('Kim Kund') }).length).toBeGreaterThan(0)
  })

  it('låter admin sätta ett nytt lösenord för en användare', async () => {
    const { user: u, repos } = setup()
    await u.click((await screen.findAllByRole('button', { name: a.setPasswordFor('Kim Kund') }))[0])
    const dialog = screen.getByRole('dialog', { name: a.setPasswordTitle })
    expect(dialog).toHaveTextContent('kim@testbolaget.se')
    await u.type(within(dialog).getByLabelText(a.newPassword), 'ettnyttlosen')
    await u.click(within(dialog).getByRole('button', { name: a.setPassword }))
    expect(repos.admin.setPassword).toHaveBeenCalledWith('user-9', 'ettnyttlosen')
    expect(await within(dialog).findByRole('status')).toHaveTextContent(a.passwordSet('kim@testbolaget.se'))
  })
})
