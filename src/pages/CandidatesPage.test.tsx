import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/download', () => ({ downloadJson: vi.fn() }))
import { downloadJson } from '@/lib/download'
import { screen, waitFor, within } from '@testing-library/react'
import CandidatesPage from './CandidatesPage'
import { renderWithProviders } from '@/test/render'
import { axeViolations } from '@/test/axe'
import { COMPANY, createFakeRepositories, makeApplication, makeCandidate, makeJob } from '@/test/fakeRepositories'
import { t } from '@/i18n/sv'

function setup(route = '/candidates') {
  const fake = createFakeRepositories({
    jobs: [makeJob({ id: 'j1', title: 'Frontend' }), makeJob({ id: 'j2', title: 'Backend' })],
    candidates: [
      makeCandidate({ id: 'c1', full_name: 'Anna Andersson', linkedin_url: 'https://linkedin.com/in/anna' }),
      makeCandidate({ id: 'c2', full_name: 'Björn Berg' }),
    ],
    applications: [
      makeApplication({ id: 'a1', candidate_id: 'c1', job_id: 'j1' }),
      makeApplication({ id: 'a2', candidate_id: 'c2', job_id: 'j2' }),
    ],
    activities: [
      {
        id: 'act1',
        candidate_id: 'c1',
        job_id: 'j1',
        type: 'stage_changed',
        from_stage: 'new',
        to_stage: 'interview',
        actor_name: 'Kim Kund',
        created_at: '2026-11-25T10:00:00Z',
      },
    ],
  })
  return { ...renderWithProviders(<CandidatesPage />, { repos: fake.repos, route }), data: fake.data }
}

const openCandidate = async (user: ReturnType<typeof setup>['user'], name: string) => {
  await user.click(await screen.findByRole('button', { name: t.candidates.open(name) }))
  return screen.findByRole('dialog', { name })
}

describe('CandidatesPage', () => {
  it('listar kandidater utan tillgänglighetsfel', async () => {
    const { container } = setup()
    expect(await screen.findByRole('button', { name: t.candidates.open('Anna Andersson') })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: t.candidates.open('Björn Berg') })).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('filtrerar på namn och meddelar antalet träffar', async () => {
    const { user } = setup()
    await screen.findByRole('button', { name: t.candidates.open('Anna Andersson') })
    await user.type(screen.getByLabelText(t.candidates.search), 'björn')
    expect(screen.queryByRole('button', { name: t.candidates.open('Anna Andersson') })).not.toBeInTheDocument()
    // Sidan har flera statusrader (t.ex. CV-ytan); antalet ska läsas upp i en av dem.
    expect(screen.getByText(t.candidates.count(1, 2))).toHaveAttribute('role', 'status')
  })

  it('läser jobbfiltret från adressen', async () => {
    setup('/candidates?job=j2')
    expect(await screen.findByRole('button', { name: t.candidates.open('Björn Berg') })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: t.candidates.open('Anna Andersson') })).not.toBeInTheDocument()
    expect(screen.getByLabelText(t.candidates.jobFilter)).toHaveValue('j2')
  })

  it('markerar kandidater som passerat lagringstiden (GDPR art. 5)', async () => {
    const fake = createFakeRepositories({
      candidates: [
        makeCandidate({ id: 'old', full_name: 'Gammal Kandidat', updated_at: '2020-01-01T00:00:00Z' }),
        makeCandidate({ id: 'new', full_name: 'Ny Kandidat', updated_at: new Date().toISOString() }),
      ],
    })
    renderWithProviders(<CandidatesPage />, { repos: fake.repos, route: '/candidates' })
    const old = await screen.findByRole('button', { name: new RegExp(t.candidates.open('Gammal Kandidat')) })
    expect(old).toHaveAccessibleName(expect.stringContaining(t.privacy.retentionBadge))
    expect(screen.getByRole('button', { name: new RegExp(t.candidates.open('Ny Kandidat')) })).not.toHaveAccessibleName(
      expect.stringContaining(t.privacy.retentionBadge),
    )
  })

  it('visar CV-status och AI-betyg per jobb som på tavlan, även för skärmläsare', async () => {
    const fake = createFakeRepositories({
      jobs: [makeJob({ id: 'j1', title: 'Frontend' }), makeJob({ id: 'j2', title: 'Backend' })],
      candidates: [
        makeCandidate({ id: 'c1', full_name: 'Anna Andersson', cv_path: `${COMPANY.id}/c1/x_anna.pdf` }),
        makeCandidate({ id: 'c2', full_name: 'Björn Berg' }),
      ],
      applications: [
        makeApplication({ id: 'a1', candidate_id: 'c1', job_id: 'j1', ai_score: 9 }),
        makeApplication({ id: 'a2', candidate_id: 'c1', job_id: 'j2' }),
        makeApplication({ id: 'a3', candidate_id: 'c2', job_id: 'j2' }),
      ],
    })
    const { container } = renderWithProviders(<CandidatesPage />, { repos: fake.repos, route: '/candidates' })

    const anna = await screen.findByRole('button', { name: t.candidates.open('Anna Andersson') })
    expect(within(anna).getByText(t.ai.badge(9))).toBeInTheDocument()
    expect(within(anna).getByText(t.board.cvBadge)).toBeInTheDocument()
    expect(anna).toHaveAccessibleDescription(`${t.board.hasCv}. ${t.candidates.aiForJob('Frontend', 9)}`)

    const bjorn = screen.getByRole('button', { name: t.candidates.open('Björn Berg') })
    expect(within(bjorn).queryByText(/^AI /)).not.toBeInTheDocument()
    expect(within(bjorn).getByText(t.board.cvBadge)).toBeInTheDocument()
    expect(bjorn).toHaveAccessibleDescription(t.board.noCv)

    expect(await axeViolations(container)).toEqual([])
  })

  it('öppnar formuläret för ny kandidat direkt från en länk och öppnar det inte igen efter stängning', async () => {
    const { user } = setup('/candidates?new=1')
    expect(await screen.findByRole('dialog', { name: t.candidates.newTitle })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByTestId('location')).not.toHaveTextContent('new=1')
  })

  it('ignorerar ett jobbfilter i adressen som inte finns bland jobben', async () => {
    setup('/candidates?job=finns-inte')
    expect(await screen.findByRole('button', { name: t.candidates.open('Anna Andersson') })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: t.candidates.open('Björn Berg') })).toBeInTheDocument()
  })

  it('skapar inte en dubblett om kopplingen till jobbet misslyckas', async () => {
    const { user, repos } = setup()
    repos.applications.create = async () => Promise.reject(new Error('jobbet stängdes'))
    await screen.findByRole('button', { name: t.candidates.open('Anna Andersson') })

    await user.click(screen.getByRole('button', { name: t.candidates.new }))
    const dialog = screen.getByRole('dialog', { name: t.candidates.newTitle })
    await user.type(within(dialog).getByLabelText(t.candidates.fields.fullName), 'Cecilia Ek')
    await user.selectOptions(within(dialog).getByLabelText(t.candidates.fields.job), 'j1')
    await user.click(within(dialog).getByRole('button', { name: t.app.save }))

    // Kandidaten finns redan: formuläret stängs och kandidaten öppnas, med ett tydligt fel.
    expect(await screen.findByRole('dialog', { name: 'Cecilia Ek' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(t.candidates.addToJobFailed)
    expect(repos.candidates.create).toHaveBeenCalledTimes(1)
  })

  it('skapar en kandidat, kopplar den till jobb och öppnar panelen', async () => {
    const { user, repos } = setup()
    await screen.findByRole('button', { name: t.candidates.open('Anna Andersson') })

    await user.click(screen.getByRole('button', { name: t.candidates.new }))
    const dialog = screen.getByRole('dialog', { name: t.candidates.newTitle })
    await user.type(within(dialog).getByLabelText(t.candidates.fields.fullName), 'Cecilia Ek')
    await user.selectOptions(within(dialog).getByLabelText(t.candidates.fields.job), 'j1')
    await user.click(within(dialog).getByRole('button', { name: t.app.save }))

    expect(repos.candidates.create).toHaveBeenCalledWith(
      COMPANY.id,
      expect.objectContaining({ full_name: 'Cecilia Ek' }),
    )
    expect(repos.applications.create).toHaveBeenCalledWith(
      expect.objectContaining({ companyId: COMPANY.id, jobId: 'j1' }),
    )
    expect(await screen.findByRole('dialog', { name: 'Cecilia Ek' })).toBeInTheDocument()
  })

  it('lämnar inte ett tomt formulär för ny kandidat bakom panelen efter att kandidaten sparats', async () => {
    const { user } = setup()
    await screen.findByRole('button', { name: t.candidates.open('Anna Andersson') })

    await user.click(screen.getByRole('button', { name: t.candidates.new }))
    const dialog = screen.getByRole('dialog', { name: t.candidates.newTitle })
    await user.type(within(dialog).getByLabelText(t.candidates.fields.fullName), 'Cecilia Ek')
    await user.click(within(dialog).getByRole('button', { name: t.app.save }))

    expect(await screen.findByRole('dialog', { name: 'Cecilia Ek' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: t.candidates.newTitle })).not.toBeInTheDocument()
    expect(screen.getByTestId('location')).not.toHaveTextContent('new=1')
  })

  describe('kandidatpanelen', () => {
    it('visar profil, jobb och historik', async () => {
      const { user } = setup()
      const panel = await openCandidate(user, 'Anna Andersson')
      expect(within(panel).getByRole('link', { name: t.panel.linkedinOpen })).toHaveAttribute(
        'href',
        'https://linkedin.com/in/anna',
      )
      expect(within(panel).getByRole('link', { name: t.panel.linkedinOpen })).toHaveAttribute(
        'rel',
        'noopener noreferrer',
      )
      expect(await within(panel).findByText('Frontend: Ny → Intervju')).toBeInTheDocument()
    })

    it('byter steg för ett jobb och bekräftar för skärmläsare', async () => {
      const { user, repos } = setup()
      const panel = await openCandidate(user, 'Anna Andersson')
      const select = await within(panel).findByLabelText(t.panel.stage('Frontend'))
      await user.selectOptions(select, 'interview')
      expect(repos.applications.setStage).toHaveBeenCalledWith('a1', 'interview')
      // Panelen har flera statusrader (t.ex. CV-delen); bekräftelsen ska ligga i en av dem.
      expect(await within(panel).findByText(t.panel.stageSaved(t.stages.interview))).toHaveAttribute('role', 'status')
    })

    it('lägger till kandidaten i ett jobb den inte redan har', async () => {
      const { user, repos } = setup()
      const panel = await openCandidate(user, 'Anna Andersson')
      // Anna har redan ett jobb, så väljaren heter "ett jobb till".
      const picker = await within(panel).findByLabelText(t.panel.chooseAnotherJob)
      expect(within(picker).queryByRole('option', { name: 'Frontend' })).not.toBeInTheDocument()
      await user.selectOptions(picker, 'j2')
      await user.click(within(panel).getByRole('button', { name: t.panel.add }))
      expect(repos.applications.create).toHaveBeenCalledWith({ companyId: COMPANY.id, candidateId: 'c1', jobId: 'j2' })
    })

    it('exporterar kandidatens data som JSON med hela historiken (GDPR art. 15 och 20)', async () => {
      const { user, repos } = setup()
      const panel = await openCandidate(user, 'Anna Andersson')
      await user.click(await within(panel).findByRole('button', { name: t.privacy.export }))
      expect(repos.activities.listAllForCandidate).toHaveBeenCalledWith('c1')
      expect(downloadJson).toHaveBeenCalledWith(
        expect.stringMatching(/^kandidat-anna-andersson-\d{4}-\d{2}-\d{2}\.json$/),
        expect.objectContaining({ candidate: expect.objectContaining({ full_name: 'Anna Andersson' }) }),
      )
    })

    it('visar fel i stället för en ofullständig export', async () => {
      const { user, repos } = setup()
      repos.activities.listAllForCandidate = async () => Promise.reject(new Error('nät'))
      vi.mocked(downloadJson).mockClear()
      const panel = await openCandidate(user, 'Anna Andersson')
      await user.click(await within(panel).findByRole('button', { name: t.privacy.export }))
      expect(await within(panel).findByRole('alert')).toHaveTextContent(t.privacy.exportFailed)
      expect(downloadJson).not.toHaveBeenCalled()
    })

    it('kallar jobbväljaren bara "Lägg till i jobb" när kandidaten saknar jobb', async () => {
      const { user } = setup()
      const panel = await openCandidate(user, 'Björn Berg')
      // Björn är kopplad till j2; ta bort kopplingen först.
      await user.click(await within(panel).findByRole('button', { name: `${t.panel.removeFromJob}: Backend` }))
      await user.click(within(panel).getByRole('button', { name: t.app.confirmDelete }))
      expect(await within(panel).findByLabelText(t.panel.chooseJob)).toBeInTheDocument()
      expect(within(panel).queryByLabelText(t.panel.chooseAnotherJob)).not.toBeInTheDocument()
    })

    it('kräver bekräftelse innan kandidaten tas bort', async () => {
      const { user, repos } = setup()
      const panel = await openCandidate(user, 'Anna Andersson')
      await user.click(await within(panel).findByRole('button', { name: t.panel.deleteCandidate }))
      expect(repos.candidates.remove).not.toHaveBeenCalled()

      await user.click(within(panel).getByRole('button', { name: t.app.confirmDelete }))
      expect(repos.candidates.remove).toHaveBeenCalledWith('c1')
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
      expect(screen.queryByRole('button', { name: t.candidates.open('Anna Andersson') })).not.toBeInTheDocument()
    })
  })
})
