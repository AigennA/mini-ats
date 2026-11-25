import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import CandidatesPage from './CandidatesPage'
import { renderWithProviders } from '@/test/render'
import { axeViolations } from '@/test/axe'
import { COMPANY, createFakeRepositories, makeCandidate, makeJob } from '@/test/fakeRepositories'
import { CV_MAX_BYTES } from '@/config'
import { t } from '@/i18n/sv'

const pdf = (name = 'cv.pdf', size = 1000) => new File([new Uint8Array(size)], name, { type: 'application/pdf' })
const OLD_PATH = `${COMPANY.id}/c2/old_gammalt-cv.pdf`

function setup() {
  const fake = createFakeRepositories({
    jobs: [makeJob({ id: 'j1', title: 'Frontend' })],
    candidates: [
      makeCandidate({ id: 'c1', full_name: 'Anna Andersson' }),
      makeCandidate({ id: 'c2', full_name: 'Björn Berg', cv_path: OLD_PATH }),
    ],
  })
  return { ...renderWithProviders(<CandidatesPage />, { repos: fake.repos }), data: fake.data }
}

// CV-kortet: tydligt att ett CV finns (märke) och vilket (filnamn).
const expectCv = (panel: HTMLElement, name: string) => {
  const card = within(panel).getByRole('group', { name: t.cv.currentLabel(name) })
  expect(within(card).getByText(name)).toBeInTheDocument()
  expect(within(card).getByText(t.cv.uploadedBadge)).toBeInTheDocument()
}

const openCandidate = async (user: ReturnType<typeof setup>['user'], name: string) => {
  await user.click(await screen.findByRole('button', { name: t.candidates.open(name) }))
  return screen.findByRole('dialog', { name })
}

describe('CV i kandidatpanelen', () => {
  afterEach(() => vi.restoreAllMocks())

  it('visar anteckningarna som en egen, rubricerad del', async () => {
    const { user, data } = setup()
    data.candidates[0].notes = 'Stark i Python.\nVill jobba hybrid.'
    const panel = await openCandidate(user, 'Anna Andersson')
    const notes = within(panel).getByRole('region', { name: t.candidates.fields.notes })
    expect(notes).toHaveTextContent('Stark i Python.')
    expect(notes).toHaveTextContent('Vill jobba hybrid.')
  })

  it('visar kandidatens avatar bredvid namnet i panelens rubrik, som på tavlan', async () => {
    const { user } = setup()
    const panel = await openCandidate(user, 'Anna Andersson')
    const heading = within(panel).getByRole('heading', { level: 2, name: 'Anna Andersson' })
    expect(heading.parentElement).toHaveTextContent('AA')
  })

  it('laddar upp ett CV i kandidatens mapp och visar det, utan tillgänglighetsfel', async () => {
    const { user, repos } = setup()
    const panel = await openCandidate(user, 'Anna Andersson')
    expect(within(panel).getByText(t.cv.none)).toBeInTheDocument()

    await user.upload(within(panel).getByLabelText(t.cv.field), pdf('Anna CV.pdf'))

    expect(repos.cvs.upload).toHaveBeenCalledWith(COMPANY.id, 'c1', expect.any(File))
    expect(await within(panel).findByText(t.cv.uploaded)).toBeInTheDocument()
    expectCv(panel, 'anna-cv.pdf')
    expect(repos.candidates.setCvPath).toHaveBeenCalledWith('c1', expect.stringMatching(/^.+\/c1\/.+_anna-cv\.pdf$/))
    expect(await axeViolations(panel)).toEqual([])
  })

  it('avvisar en fil som inte är PDF utan att ladda upp den', async () => {
    const { user, repos } = setup()
    const panel = await openCandidate(user, 'Anna Andersson')
    const word = new File(['x'], 'cv.docx', { type: 'application/msword' })
    fireEvent.change(within(panel).getByLabelText(t.cv.field), { target: { files: [word] } })

    expect(await within(panel).findByText(t.cv.errors.notPdf)).toBeInTheDocument()
    expect(within(panel).getByLabelText(t.cv.field)).toHaveAttribute('aria-invalid', 'true')
    expect(repos.cvs.upload).not.toHaveBeenCalled()
  })

  it('avvisar en för stor fil', async () => {
    const { user, repos } = setup()
    const panel = await openCandidate(user, 'Anna Andersson')
    await user.upload(within(panel).getByLabelText(t.cv.field), pdf('stor.pdf', CV_MAX_BYTES + 1))
    expect(await within(panel).findByText(t.cv.errors.tooLarge)).toBeInTheDocument()
    expect(repos.cvs.upload).not.toHaveBeenCalled()
  })

  it('tar bort den gamla filen när CV:t byts', async () => {
    const { user, repos } = setup()
    const panel = await openCandidate(user, 'Björn Berg')
    expectCv(panel, 'gammalt-cv.pdf')

    await user.upload(within(panel).getByLabelText(t.cv.field), pdf('nytt.pdf'))
    await within(panel).findByText(t.cv.uploaded)
    expect(repos.cvs.remove).toHaveBeenCalledWith(OLD_PATH)
  })

  it('tar inte bort den gamla filen om uppladdningen misslyckas', async () => {
    const { user, repos } = setup()
    repos.cvs.upload = vi.fn(async () => Promise.reject(new Error('nätverk')))
    const panel = await openCandidate(user, 'Björn Berg')
    await user.upload(within(panel).getByLabelText(t.cv.field), pdf('nytt.pdf'))

    expect(await within(panel).findByText(t.cv.errors.uploadFailed)).toBeInTheDocument()
    expect(repos.cvs.remove).not.toHaveBeenCalled()
    expect(repos.candidates.setCvPath).not.toHaveBeenCalled()
  })

  it('tar bort den nya filen igen om den inte kunde kopplas till kandidaten (inga föräldralösa CV)', async () => {
    const { user, repos } = setup()
    repos.candidates.setCvPath = vi.fn(async () => Promise.reject(new Error('rls')))
    const panel = await openCandidate(user, 'Anna Andersson')
    await user.upload(within(panel).getByLabelText(t.cv.field), pdf('anna.pdf'))

    expect(await within(panel).findByText(t.cv.errors.uploadFailed)).toBeInTheDocument()
    const uploaded = await (repos.cvs.upload as ReturnType<typeof vi.fn>).mock.results[0].value
    expect(repos.cvs.remove).toHaveBeenCalledWith(uploaded)
  })

  it('öppnar CV:t med en kortlivad länk', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const { user, repos } = setup()
    const panel = await openCandidate(user, 'Björn Berg')
    await user.click(within(panel).getByRole('button', { name: t.cv.open }))

    expect(repos.cvs.openUrl).toHaveBeenCalledWith(OLD_PATH)
    await waitFor(() => expect(open).toHaveBeenCalledWith(expect.stringContaining('signed'), '_blank', 'noopener'))
  })

  it('kräver bekräftelse innan CV:t tas bort', async () => {
    const { user, repos } = setup()
    const panel = await openCandidate(user, 'Björn Berg')
    await user.click(within(panel).getByRole('button', { name: t.cv.remove }))
    expect(repos.cvs.remove).not.toHaveBeenCalled()

    await user.click(within(panel).getByRole('button', { name: t.app.confirmDelete }))
    expect(repos.cvs.remove).toHaveBeenCalledWith(OLD_PATH)
    expect(repos.candidates.setCvPath).toHaveBeenCalledWith('c2', null)
    expect(await within(panel).findByText(t.cv.none)).toBeInTheDocument()
  })

  it('tar bort CV-filen när kandidaten tas bort (GDPR)', async () => {
    const { user, repos } = setup()
    const panel = await openCandidate(user, 'Björn Berg')
    await user.click(within(panel).getByRole('button', { name: t.panel.deleteCandidate }))
    await user.click(within(panel).getAllByRole('button', { name: t.app.confirmDelete }).at(-1)!)

    await waitFor(() => expect(repos.candidates.remove).toHaveBeenCalledWith('c2'))
    expect(repos.cvs.remove).toHaveBeenCalledWith(OLD_PATH)
  })

  it('behåller kandidaten om CV-filen inte kunde tas bort', async () => {
    const { user, repos } = setup()
    repos.cvs.remove = vi.fn(async () => Promise.reject(new Error('lagring nere')))
    const panel = await openCandidate(user, 'Björn Berg')
    await user.click(within(panel).getByRole('button', { name: t.panel.deleteCandidate }))
    await user.click(within(panel).getAllByRole('button', { name: t.app.confirmDelete }).at(-1)!)

    expect(await within(panel).findByText(t.candidates.deleteFailed)).toBeInTheDocument()
    expect(repos.candidates.remove).not.toHaveBeenCalled()
  })
})

describe('CV i formuläret för ny kandidat', () => {
  it('laddar upp CV:t efter att kandidaten skapats', async () => {
    const { user, repos } = setup()
    await screen.findByRole('button', { name: t.candidates.open('Anna Andersson') })
    await user.click(screen.getByRole('button', { name: t.candidates.new }))
    const dialog = screen.getByRole('dialog', { name: t.candidates.newTitle })
    await user.type(within(dialog).getByLabelText(t.candidates.fields.fullName), 'Cecilia Ek')
    await user.upload(within(dialog).getByLabelText(t.cv.field), pdf('cecilia.pdf'))
    await user.click(within(dialog).getByRole('button', { name: t.app.save }))

    const created = await screen.findByRole('dialog', { name: 'Cecilia Ek' })
    const id = (repos.candidates.create as ReturnType<typeof vi.fn>).mock.results[0].value
    const candidate = await id
    expect(repos.cvs.upload).toHaveBeenCalledWith(COMPANY.id, candidate.id, expect.any(File))
    expectCv(created, 'cecilia.pdf')
  })

  it('visar fel för en fil som inte är PDF innan något sparas', async () => {
    const { user, repos } = setup()
    await screen.findByRole('button', { name: t.candidates.open('Anna Andersson') })
    await user.click(screen.getByRole('button', { name: t.candidates.new }))
    const dialog = screen.getByRole('dialog', { name: t.candidates.newTitle })
    await user.type(within(dialog).getByLabelText(t.candidates.fields.fullName), 'Cecilia Ek')
    fireEvent.change(within(dialog).getByLabelText(t.cv.field), {
      target: { files: [new File(['x'], 'cv.png', { type: 'image/png' })] },
    })
    await user.click(within(dialog).getByRole('button', { name: t.app.save }))

    expect(await within(dialog).findByText(t.cv.errors.notPdf)).toBeInTheDocument()
    expect(repos.candidates.create).not.toHaveBeenCalled()
  })
})
