import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import JobsPage from './JobsPage'
import { renderWithProviders } from '@/test/render'
import { axeViolations } from '@/test/axe'
import { COMPANY, createFakeRepositories, makeApplication, makeCandidate, makeJob } from '@/test/fakeRepositories'
import { t } from '@/i18n/sv'
import { JOBS_VIEW_STORAGE_KEY } from '@/config'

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
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Frontendutvecklare' })).not.toBeInTheDocument())
  })

  it('sammanfattar jobben och visar processen per jobb', async () => {
    const fake = createFakeRepositories({
      jobs: [makeJob({ id: 'j1', title: 'Data Scientist' })],
      candidates: [makeCandidate({ id: 'c1' }), makeCandidate({ id: 'c2' }), makeCandidate({ id: 'c3' })],
      applications: [
        makeApplication({ candidate_id: 'c1', job_id: 'j1', stage: 'new' }),
        makeApplication({ candidate_id: 'c2', job_id: 'j1', stage: 'interview' }),
        makeApplication({ candidate_id: 'c3', job_id: 'j1', stage: 'hired' }),
      ],
    })
    const { container } = renderWithProviders(<JobsPage />, { repos: fake.repos })
    expect(await screen.findByText(t.jobs.stats.open)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: t.jobs.pipelineLabel('Ny 1, Intervju 1, Anställd 1') })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: t.jobs.showBoardFor('Data Scientist') })).toHaveAttribute(
      'href',
      '/board?job=j1',
    )
    expect(await axeViolations(container)).toEqual([])
  })

  it('söker bland jobben', async () => {
    const { user } = setup()
    await screen.findByRole('heading', { name: 'Frontendutvecklare' })
    await user.click(screen.getByRole('button', { name: t.jobs.filters.all }))
    await user.type(screen.getByLabelText(t.jobs.search), 'sälj')
    expect(screen.queryByRole('heading', { name: 'Frontendutvecklare' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Säljare' })).toBeInTheDocument()
  })

  it('växlar till listvy och kommer ihåg valet', async () => {
    const { user, unmount } = setup()
    await screen.findByRole('heading', { name: 'Frontendutvecklare' })
    await user.click(screen.getByRole('button', { name: t.jobs.views.list }))
    const table = screen.getByRole('table', { name: t.jobs.title })
    expect(within(table).getByRole('button', { name: 'Frontendutvecklare' })).toBeInTheDocument()
    expect(localStorage.getItem(JOBS_VIEW_STORAGE_KEY)).toBe('list')

    unmount()
    setup()
    expect(await screen.findByRole('table', { name: t.jobs.title })).toBeInTheDocument()
    localStorage.clear()
  })

  it('visar jobbets beskrivning med radbrytningar när man klickar på titeln', async () => {
    const description = 'Om rollen\nVi söker någon.\n\nDu kommer att\n- Bygga saker'
    const fake = createFakeRepositories({ jobs: [makeJob({ id: 'j1', title: 'Data Scientist', description })] })
    const { user } = renderWithProviders(<JobsPage />, { repos: fake.repos })

    // Rubriken heter bara jobbets titel (inget "Visa" framför) när man bläddrar bland rubriker.
    expect(await screen.findByRole('heading', { level: 2, name: 'Data Scientist' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Data Scientist' }))
    const dialog = screen.getByRole('dialog', { name: 'Data Scientist' })
    const text = within(dialog).getByText(/Om rollen/)
    expect(text.textContent).toBe(description)
    expect(text).toHaveClass('whitespace-pre-wrap')

    await user.click(within(dialog).getByRole('button', { name: t.app.edit }))
    expect(screen.getByRole('dialog', { name: t.jobs.editTitle })).toBeInTheDocument()
  })

  it('säger tydligt när ett jobb saknar beskrivning', async () => {
    const fake = createFakeRepositories({ jobs: [makeJob({ id: 'j1', title: 'Säljare', description: null })] })
    const { user } = renderWithProviders(<JobsPage />, { repos: fake.repos })
    await user.click(await screen.findByRole('button', { name: 'Säljare' }))
    expect(within(screen.getByRole('dialog')).getByText(t.jobs.noDescription)).toBeInTheDocument()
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
