import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CandidateForm from './CandidateForm'
import { axeViolations } from '@/test/axe'
import { makeJob } from '@/test/fakeRepositories'
import { t } from '@/i18n/sv'

const f = t.candidates.fields
const jobs = [makeJob({ id: 'job-a', title: 'Frontend' }), makeJob({ id: 'job-b', title: 'Backend', status: 'closed' })]

describe('CandidateForm', () => {
  it('har inga tillgänglighetsfel', async () => {
    const { container } = render(<CandidateForm jobs={jobs} onSubmit={vi.fn()} />)
    expect(await axeViolations(container)).toEqual([])
  })

  it('erbjuder bara öppna jobb', () => {
    render(<CandidateForm jobs={jobs} onSubmit={vi.fn()} />)
    const select = screen.getByLabelText(f.job)
    expect(select).toHaveTextContent('Frontend')
    expect(select).not.toHaveTextContent('Backend')
  })

  it('skickar normaliserade värden och valt jobb', async () => {
    const onSubmit = vi.fn(async () => {})
    const user = userEvent.setup()
    render(<CandidateForm jobs={jobs} onSubmit={onSubmit} />)

    await user.type(screen.getByLabelText(f.fullName), 'Anna Andersson')
    await user.type(screen.getByLabelText(f.linkedin), 'linkedin.com/in/anna')
    await user.selectOptions(screen.getByLabelText(f.job), 'job-a')
    await user.click(screen.getByRole('button', { name: t.app.save }))

    expect(onSubmit).toHaveBeenCalledWith(
      {
        full_name: 'Anna Andersson',
        email: null,
        phone: null,
        linkedin_url: 'https://linkedin.com/in/anna',
        notes: null,
      },
      'job-a',
      null,
    )
  })

  it('visar alla fel och fokuserar det första', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(<CandidateForm jobs={jobs} onSubmit={onSubmit} />)

    await user.type(screen.getByLabelText(f.email), 'fel')
    await user.type(screen.getByLabelText(f.linkedin), 'javascript:alert(1)')
    // Kringgå webbläsarens egen required-kontroll för att testa vår validering.
    screen.getByLabelText(f.fullName).removeAttribute('required')
    screen.getByLabelText(f.email).setAttribute('type', 'text')
    await user.click(screen.getByRole('button', { name: t.app.save }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByLabelText(f.fullName)).toHaveAccessibleDescription(t.candidates.errors.nameRequired)
    expect(screen.getByLabelText(f.email)).toHaveAccessibleDescription(t.candidates.errors.emailInvalid)
    expect(screen.getByLabelText(f.linkedin)).toHaveAccessibleDescription(t.candidates.errors.urlInvalid)
    expect(screen.getByLabelText(f.fullName)).toHaveFocus()
  })

  it('döljer jobbvalet vid redigering', () => {
    render(<CandidateForm jobs={jobs} onSubmit={vi.fn()} showJobPicker={false} />)
    expect(screen.queryByLabelText(f.job)).not.toBeInTheDocument()
  })

  describe('CV före sparande', () => {
    const pdf = (name = 'cv.pdf') => new File([new Uint8Array(500)], name, { type: 'application/pdf' })

    it('erbjuder att byta och ta bort ett valt CV, och sparar sedan utan CV', async () => {
      const onSubmit = vi.fn(async () => {})
      const user = userEvent.setup()
      const { container } = render(<CandidateForm jobs={jobs} onSubmit={onSubmit} />)
      expect(screen.queryByRole('button', { name: t.cv.remove })).not.toBeInTheDocument()

      await user.upload(screen.getByLabelText(t.cv.field), pdf('anna.pdf'))
      expect(screen.getByText('anna.pdf')).toBeInTheDocument()
      expect(screen.getByText(t.cv.replace)).toBeInTheDocument()
      expect(await axeViolations(container)).toEqual([])

      await user.click(screen.getByRole('button', { name: t.cv.remove }))
      expect(screen.getByText(t.files.none)).toBeInTheDocument()
      expect(screen.getByText(t.files.choose)).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: t.cv.remove })).not.toBeInTheDocument()
      // Fokus tappas inte när knappen försvinner.
      expect(screen.getByLabelText(t.cv.field)).toHaveFocus()

      await user.type(screen.getByLabelText(f.fullName), 'Anna Andersson')
      await user.click(screen.getByRole('button', { name: t.app.save }))
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ full_name: 'Anna Andersson' }), null, null)
    })

    it('byter ett valt CV mot ett annat', async () => {
      const onSubmit = vi.fn(async () => {})
      const user = userEvent.setup()
      render(<CandidateForm jobs={jobs} onSubmit={onSubmit} />)

      await user.upload(screen.getByLabelText(t.cv.field), pdf('forsta.pdf'))
      await user.upload(screen.getByLabelText(t.cv.field), pdf('andra.pdf'))
      expect(screen.getByText('andra.pdf')).toBeInTheDocument()

      await user.type(screen.getByLabelText(f.fullName), 'Anna Andersson')
      await user.click(screen.getByRole('button', { name: t.app.save }))
      expect(onSubmit).toHaveBeenCalledWith(expect.anything(), null, expect.objectContaining({ name: 'andra.pdf' }))
    })

    it('låter ett CV som dragits in tas bort innan kandidaten sparas', async () => {
      const onSubmit = vi.fn(async () => {})
      const user = userEvent.setup()
      const values = { full_name: 'Anna Andersson', email: '', phone: '', linkedin_url: '', notes: '' }
      render(<CandidateForm jobs={jobs} prefill={{ values, cv: pdf('dragen.pdf') }} onSubmit={onSubmit} />)

      expect(screen.getByText('dragen.pdf')).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: t.cv.remove }))
      await user.click(screen.getByRole('button', { name: t.app.save }))
      expect(onSubmit).toHaveBeenCalledWith(expect.anything(), null, null)
    })
  })
})
