import { describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import CandidatesPage from './CandidatesPage'
import BoardPage from './BoardPage'
import { renderWithProviders } from '@/test/render'
import { axeViolations } from '@/test/axe'
import {
  COMPANY,
  FAKE_CV_EXTRACTION,
  createFakeRepositories,
  makeApplication,
  makeCandidate,
  makeJob,
} from '@/test/fakeRepositories'
import { RepositoryError } from '@/data/repositories'
import { peekCvDraft } from '@/data/cvDraft'
import { t } from '@/i18n/sv'

const pdf = (name = 'elias.pdf') => new File([new Uint8Array(500)], name, { type: 'application/pdf' })
const dropOn = (zone: HTMLElement, file: File) =>
  fireEvent.drop(zone, { dataTransfer: { files: [file], types: ['Files'] } })

function setup(page: 'candidates' | 'board' = 'candidates') {
  const fake = createFakeRepositories({ jobs: [makeJob({ id: 'j1', title: 'Backendutvecklare (.NET)' })] })
  const ui = page === 'candidates' ? <CandidatesPage /> : <BoardPage />
  return renderWithProviders(ui, { repos: fake.repos, route: `/${page}` })
}

const zone = () => screen.getByRole('region', { name: t.cvDrop.label })

describe('Skapa kandidat från CV (spec 002)', () => {
  it('öppnar formuläret ifyllt av AI med CV:t valt, och sparar först när rekryteraren gör det', async () => {
    const { user, repos } = setup()
    await screen.findByRole('button', { name: t.candidates.new })
    expect(await axeViolations(zone())).toEqual([])

    dropOn(zone(), pdf())

    const dialog = await screen.findByRole('dialog', { name: t.candidates.newTitle })
    expect(repos.cvs.parse).toHaveBeenCalledWith(expect.any(File))
    expect(within(dialog).getByText(t.cvDrop.aiNote)).toBeInTheDocument()
    expect(within(dialog).getByLabelText(t.candidates.fields.fullName)).toHaveValue(FAKE_CV_EXTRACTION.full_name)
    expect(within(dialog).getByLabelText(t.candidates.fields.email)).toHaveValue(FAKE_CV_EXTRACTION.email)
    expect(within(dialog).getByLabelText(t.candidates.fields.linkedin)).toHaveValue(FAKE_CV_EXTRACTION.linkedin_url)
    expect(within(dialog).getByLabelText(t.candidates.fields.notes)).toHaveValue(FAKE_CV_EXTRACTION.summary)
    expect(within(dialog).getByText('elias.pdf')).toBeInTheDocument()
    expect(repos.candidates.create).not.toHaveBeenCalled()

    await user.click(within(dialog).getByRole('button', { name: t.app.save }))
    expect(repos.candidates.create).toHaveBeenCalledWith(
      COMPANY.id,
      expect.objectContaining({ full_name: FAKE_CV_EXTRACTION.full_name }),
    )
    expect(repos.cvs.upload).toHaveBeenCalledWith(COMPANY.id, expect.any(String), expect.any(File))
  })

  it('går också att använda utan att dra, med knappen', async () => {
    const { user, repos } = setup()
    await screen.findByRole('button', { name: t.candidates.new })
    await user.upload(within(zone()).getByLabelText(t.cvDrop.choose), pdf())
    expect(await screen.findByRole('dialog', { name: t.candidates.newTitle })).toBeInTheDocument()
    expect(repos.cvs.parse).toHaveBeenCalled()
  })

  it('stoppar en fil som inte är PDF utan att anropa AI', async () => {
    const { repos } = setup()
    await screen.findByRole('button', { name: t.candidates.new })
    dropOn(zone(), new File(['x'], 'cv.docx', { type: 'application/msword' }))
    expect(await within(zone()).findByRole('alert')).toHaveTextContent(t.cv.errors.notPdf)
    expect(repos.cvs.parse).not.toHaveBeenCalled()
  })

  it('visar felet från tjänsten och öppnar inget formulär', async () => {
    const { repos } = setup()
    repos.cvs.parse = vi.fn(async () => Promise.reject(new RepositoryError('AI-funktionerna är inte aktiverade.')))
    await screen.findByRole('button', { name: t.candidates.new })
    dropOn(zone(), pdf())
    expect(await within(zone()).findByRole('alert')).toHaveTextContent('AI-funktionerna är inte aktiverade.')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('ett CV som släpps på listan eller på ett kort på tavlan gör ingenting', async () => {
    const fake = createFakeRepositories({
      jobs: [makeJob({ id: 'j1', title: 'Backendutvecklare (.NET)' })],
      candidates: [makeCandidate({ id: 'c1', full_name: 'Anna Andersson' })],
      applications: [makeApplication({ id: 'a1', candidate_id: 'c1', job_id: 'j1' })],
    })
    const list = renderWithProviders(<CandidatesPage />, { repos: fake.repos, route: '/candidates' })
    dropOn(await screen.findByRole('button', { name: t.candidates.open('Anna Andersson') }), pdf())
    list.unmount()

    renderWithProviders(<BoardPage />, { repos: fake.repos, route: '/board' })
    const card = await screen.findByRole('button', {
      name: t.board.openCard('Anna Andersson', 'Backendutvecklare (.NET)'),
    })
    dropOn(card, pdf())
    dropOn(card.closest('section')!, pdf())

    expect(fake.repos.cvs.parse).not.toHaveBeenCalled()
    expect(fake.repos.cvs.upload).not.toHaveBeenCalled()
    expect(fake.repos.candidates.create).not.toHaveBeenCalled()
    expect(fake.repos.candidates.setCvPath).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/board')
  })

  it('från tavlan leder ett CV till det ifyllda formuläret på Kandidater', async () => {
    setup('board')
    dropOn(await screen.findByRole('region', { name: t.cvDrop.label }), pdf())
    await vi.waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/candidates?new=1'))
    expect(peekCvDraft()?.values.full_name).toBe(FAKE_CV_EXTRACTION.full_name)
  })
})
