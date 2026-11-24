import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CreateUserForm from './CreateUserForm'
import { axeViolations } from '@/test/axe'
import { COMPANY } from '@/test/fakeRepositories'
import { t } from '@/i18n/sv'

const c = t.admin.create
const OTHER = { id: 'company-2', name: 'Nordbolaget', created_at: '2026-11-24T10:00:00Z' }

const fill = async (user: ReturnType<typeof userEvent.setup>, name: string, email: string) => {
  await user.type(screen.getByLabelText(t.admin.name), name)
  await user.type(screen.getByLabelText(t.admin.email), email)
  await user.type(screen.getByLabelText(t.admin.tempPassword), 'ettlosenord')
}

describe('CreateUserForm', () => {
  it('frågar först vad som ska skapas och har inga tillgänglighetsfel', async () => {
    const { container } = render(<CreateUserForm companies={[COMPANY]} onSubmit={vi.fn()} />)
    const group = screen.getByRole('radiogroup', { name: c.question })
    expect(group).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: new RegExp(c.kinds.customer.title) })).toBeChecked()
    expect(await axeViolations(container)).toEqual([])
  })

  it('skapar en ny kund med företag och kontaktperson', async () => {
    const onSubmit = vi.fn(async () => {})
    const user = userEvent.setup()
    render(<CreateUserForm companies={[COMPANY]} onSubmit={onSubmit} />)
    await user.type(screen.getByLabelText(t.admin.companyName), 'Devotion Ventures AB')
    await fill(user, 'Jonas Claes', 'jonas@example.com')
    await user.click(screen.getByRole('button', { name: c.submit.customer }))
    expect(onSubmit).toHaveBeenCalledWith({
      role: 'customer',
      company_name: 'Devotion Ventures AB',
      full_name: 'Jonas Claes',
      email: 'jonas@example.com',
      password: 'ettlosenord',
    })
  })

  it('lägger till en användare hos en befintlig kund', async () => {
    const onSubmit = vi.fn(async () => {})
    const user = userEvent.setup()
    render(<CreateUserForm companies={[COMPANY, OTHER]} onSubmit={onSubmit} />)
    await user.click(screen.getByRole('radio', { name: new RegExp(c.kinds.user.title) }))
    expect(screen.queryByLabelText(t.admin.companyName)).not.toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText(c.company), OTHER.id)
    await fill(user, 'Kim Kund', 'kim@example.com')
    await user.click(screen.getByRole('button', { name: c.submit.user }))
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ role: 'customer', company_id: OTHER.id }))
  })

  it('skapar en admin utan företag och förklarar vad det innebär', async () => {
    const onSubmit = vi.fn(async () => {})
    const user = userEvent.setup()
    render(<CreateUserForm companies={[COMPANY]} onSubmit={onSubmit} />)
    await user.click(screen.getByRole('radio', { name: new RegExp(c.kinds.admin.title) }))
    expect(screen.getByText(c.adminNote)).toBeInTheDocument()
    expect(screen.queryByLabelText(c.company)).not.toBeInTheDocument()
    await fill(user, 'Ada Admin', 'ada@example.com')
    await user.click(screen.getByRole('button', { name: c.submit.admin }))
    expect(onSubmit).toHaveBeenCalledWith({
      role: 'admin',
      full_name: 'Ada Admin',
      email: 'ada@example.com',
      password: 'ettlosenord',
    })
  })

  it('kan öppnas med en kund redan vald', () => {
    render(<CreateUserForm companies={[COMPANY, OTHER]} onSubmit={vi.fn()} initialCompanyId={OTHER.id} />)
    expect(screen.getByRole('radio', { name: new RegExp(c.kinds.user.title) })).toBeChecked()
    expect(screen.getByLabelText(c.company)).toHaveValue(OTHER.id)
  })
})
