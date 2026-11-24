import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import JobsPage from './JobsPage'
import { renderWithProviders } from '@/test/render'
import { axeViolations } from '@/test/axe'
import { COMPANY, createFakeRepositories, makeJob } from '@/test/fakeRepositories'
import { t } from '@/i18n/sv'

function setup() {
  const fake = createFakeRepositories({
    jobs: [
      makeJob({ id: 'j1', title: 'Frontendutvecklare', status: 'open' }),
      makeJob({ id: 'j2', title: 'Säljare', status: 'closed' }),
    ],
  })
  return { ...renderWithProviders(<JobsPage />, { repos: fake.repos }), data: fake.data }
}

describe('JobsPage', () => {
  it('visar öppna jobb som standard och har inga tillgänglighetsfel', async () => {
    const { container } = setup()
    expect(await screen.findByRole('heading', { name: 'Frontendutvecklare' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Säljare' })).not.toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('byter vy med filterknapparna och markerar vald knapp', async () => {
    const { user } = setup()
    await screen.findByRole('heading', { name: 'Frontendutvecklare' })

    const closed = screen.getByRole('button', { name: t.jobs.filters.closed })
    await user.click(closed)
    expect(closed).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('heading', { name: 'Säljare' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Frontendutvecklare' })).not.toBeInTheDocument()
  })

  it('skapar ett jobb för aktuellt företag och visar det i listan', async () => {
    const { user, repos } = setup()
    await screen.findByRole('heading', { name: 'Frontendutvecklare' })

    await user.click(screen.getByRole('button', { name: t.jobs.new }))
    const dialog = screen.getByRole('dialog', { name: t.jobs.newTitle })
    await user.type(within(dialog).getByLabelText(t.jobs.fields.title), 'Projektledare')
    await user.click(within(dialog).getByRole('button', { name: t.app.save }))

    expect(repos.jobs.create).toHaveBeenCalledWith(COMPANY.id, {
      title: 'Projektledare',
      location: null,
      description: null,
    })
    expect(await screen.findByRole('heading', { name: 'Projektledare' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(t.jobs.saved)
  })

  it('stänger ett jobb', async () => {
    const { user, repos } = setup()
    const card = (await screen.findByRole('heading', { name: 'Frontendutvecklare' })).closest('li')!
    await user.click(within(card).getByRole('button', { name: t.jobs.close }))
    expect(repos.jobs.setStatus).toHaveBeenCalledWith('j1', 'closed')
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Frontendutvecklare' })).not.toBeInTheDocument(),
    )
  })

  it('öppnar formuläret för nytt jobb direkt från en länk', async () => {
    const fake = createFakeRepositories()
    renderWithProviders(<JobsPage />, { repos: fake.repos, route: '/jobs?new=1' })
    expect(await screen.findByRole('dialog', { name: t.jobs.newTitle })).toBeInTheDocument()
  })

  it('visar ett fel om jobben inte kan hämtas', async () => {
    const fake = createFakeRepositories()
    fake.repos.jobs.list = async () => Promise.reject(new Error('nät'))
    renderWithProviders(<JobsPage />, { repos: fake.repos })
    expect(await screen.findByRole('alert')).toHaveTextContent(t.jobs.loadFailed)
  })
})
