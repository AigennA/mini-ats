import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import JobForm from './JobForm'
import { axeViolations } from '@/test/axe'
import { makeJob } from '@/test/fakeRepositories'
import { t } from '@/i18n/sv'

const f = t.jobs.fields

describe('JobForm', () => {
  it('har etiketter på alla fält och inga tillgänglighetsfel', async () => {
    const { container } = render(<JobForm onSubmit={vi.fn()} />)
    expect(screen.getByLabelText(f.title)).toBeRequired()
    expect(screen.getByLabelText(f.location)).toBeInTheDocument()
    expect(screen.getByLabelText(f.description)).toHaveAccessibleDescription(f.descriptionHint)
    expect(await axeViolations(container)).toEqual([])
  })

  it('skickar normaliserade värden', async () => {
    const onSubmit = vi.fn(async () => {})
    const user = userEvent.setup()
    render(<JobForm onSubmit={onSubmit} />)

    await user.type(screen.getByLabelText(f.title), '  Backendutvecklare ')
    await user.type(screen.getByLabelText(f.location), 'Göteborg')
    await user.click(screen.getByRole('button', { name: t.app.save }))

    expect(onSubmit).toHaveBeenCalledWith({ title: 'Backendutvecklare', location: 'Göteborg', description: null })
  })

  it('visar fel kopplat till fältet när titeln bara är blanksteg', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(<JobForm onSubmit={onSubmit} />)

    await user.type(screen.getByLabelText(f.title), '   ')
    await user.click(screen.getByRole('button', { name: t.app.save }))

    const title = screen.getByLabelText(f.title)
    expect(onSubmit).not.toHaveBeenCalled()
    expect(title).toHaveAttribute('aria-invalid', 'true')
    expect(title).toHaveAccessibleDescription(t.jobs.errors.titleRequired)
    expect(title).toHaveFocus()
  })

  it('fyller i befintligt jobb vid redigering', () => {
    render(<JobForm initial={makeJob({ title: 'Designer', location: 'Malmö' })} onSubmit={vi.fn()} />)
    expect(screen.getByLabelText(f.title)).toHaveValue('Designer')
    expect(screen.getByLabelText(f.location)).toHaveValue('Malmö')
  })

  it('visar ett meddelande om sparandet misslyckas', async () => {
    const user = userEvent.setup()
    render(<JobForm onSubmit={vi.fn(async () => Promise.reject(new Error('nät')))} />)
    await user.type(screen.getByLabelText(f.title), 'Titel')
    await user.click(screen.getByRole('button', { name: t.app.save }))
    expect(await screen.findByRole('alert')).toHaveTextContent(t.jobs.saveFailed)
  })
})
