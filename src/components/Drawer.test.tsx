import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Drawer from './Drawer'
import { axeViolations } from '@/test/axe'
import { t } from '@/i18n/sv'

function Harness({ onClose = vi.fn() }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Öppna</button>
      {open && (
        <Drawer
          title="Panel"
          onClose={() => {
            onClose()
            setOpen(false)
          }}
        >
          <input aria-label="Första" />
          <button>Sista</button>
        </Drawer>
      )}
    </>
  )
}

describe('Drawer', () => {
  it('är en namngiven modal dialog utan tillgänglighetsfel', async () => {
    const { container } = render(
      <Drawer title="Panel" onClose={() => {}}>
        <p>Innehåll</p>
      </Drawer>,
    )
    const dialog = screen.getByRole('dialog', { name: 'Panel' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(await axeViolations(container)).toEqual([])
  })

  it('kan visa något före titeln, t.ex. en avatar, utan att det ändrar dialogens namn', () => {
    render(
      <Drawer title="Sara Lindqvist" leading={<span data-testid="avatar">SL</span>} onClose={() => {}}>
        <p>Innehåll</p>
      </Drawer>,
    )
    const dialog = screen.getByRole('dialog', { name: 'Sara Lindqvist' })
    expect(screen.getByTestId('avatar')).toBeInTheDocument()
    expect(dialog).toContainElement(screen.getByTestId('avatar'))
  })

  it('flyttar fokus in i panelen när den öppnas', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Öppna' }))
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement)
  })

  it('håller tabb-fokus inne i panelen åt båda hållen', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Öppna' }))

    screen.getByRole('button', { name: 'Sista' }).focus()
    await user.tab()
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: t.app.close }))

    await user.tab({ shift: true })
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Sista' }))
  })

  it('stängs med Escape och lämnar tillbaka fokus till knappen som öppnade den', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(<Harness onClose={onClose} />)
    const opener = screen.getByRole('button', { name: 'Öppna' })
    await user.click(opener)

    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.activeElement).toBe(opener)
  })

  it('stängs med stängknappen', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(<Harness onClose={onClose} />)
    await user.click(screen.getByRole('button', { name: 'Öppna' }))
    await user.click(screen.getByRole('button', { name: t.app.close }))
    expect(onClose).toHaveBeenCalledOnce()
  })
})
