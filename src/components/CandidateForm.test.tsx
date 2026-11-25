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
})
