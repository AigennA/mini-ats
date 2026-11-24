import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SetPasswordForm from './SetPasswordForm'
import { axeViolations } from '@/test/axe'
import { RepositoryError } from '@/data/repositories'
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from '@/config'
import { t } from '@/i18n/sv'

const a = t.admin

describe('SetPasswordForm', () => {
  it('är dolt som standard, kan visas och har inga tillgänglighetsfel', async () => {
    const user = userEvent.setup()
    const { container } = render(<SetPasswordForm email="kund@x.se" onSubmit={vi.fn()} />)
    const field = screen.getByLabelText(a.newPassword)
    expect(field).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: a.showPassword }))
    expect(field).toHaveAttribute('type', 'text')
    expect(await axeViolations(container)).toEqual([])
  })

  it('kräver minsta längd innan något skickas', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(<SetPasswordForm email="kund@x.se" onSubmit={onSubmit} />)
    await user.type(screen.getByLabelText(a.newPassword), 'kort')
    await user.click(screen.getByRole('button', { name: a.setPassword }))
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByLabelText(a.newPassword)).toHaveAccessibleDescription(
      expect.stringContaining(a.passwordLength(MIN_PASSWORD_LENGTH, MAX_PASSWORD_LENGTH)),
    )
  })

  it('tar bort felet när användaren börjar skriva igen', async () => {
    const user = userEvent.setup()
    render(<SetPasswordForm email="kund@x.se" onSubmit={vi.fn()} />)
    const field = screen.getByLabelText(a.newPassword)
    await user.type(field, 'kort')
    await user.click(screen.getByRole('button', { name: a.setPassword }))
    expect(field).toHaveAttribute('aria-invalid', 'true')
    await user.type(field, 'x')
    expect(field).not.toHaveAttribute('aria-invalid')
  })

  it('skickar lösenordet och bekräftar för vem det sattes', async () => {
    const onSubmit = vi.fn(async () => {})
    const user = userEvent.setup()
    render(<SetPasswordForm email="kund@x.se" onSubmit={onSubmit} />)
    await user.type(screen.getByLabelText(a.newPassword), 'ettnyttlosen')
    await user.click(screen.getByRole('button', { name: a.setPassword }))
    expect(onSubmit).toHaveBeenCalledWith('ettnyttlosen')
    expect(await screen.findByRole('status')).toHaveTextContent(a.passwordSet('kund@x.se'))
    expect(screen.getByLabelText(a.newPassword)).toHaveValue('')
  })

  it('visar serverns felmeddelande', async () => {
    const user = userEvent.setup()
    render(
      <SetPasswordForm
        email="kund@x.se"
        onSubmit={vi.fn(async () => Promise.reject(new RepositoryError('Bara admin får byta lösenord')))}
      />,
    )
    await user.type(screen.getByLabelText(a.newPassword), 'ettnyttlosen')
    await user.click(screen.getByRole('button', { name: a.setPassword }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Bara admin får byta lösenord')
  })
})
