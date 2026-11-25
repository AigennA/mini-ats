import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FileInput } from './ui'
import { axeViolations } from '@/test/axe'
import { t } from '@/i18n/sv'

describe('FileInput', () => {
  it('har svensk knapptext, visar vald fil och nås med etiketten', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    const { container } = render(
      <FileInput id="cv" label="CV (PDF)" accept="application/pdf" fileName={null} onChange={onChange} />,
    )
    expect(screen.getByText(t.files.choose)).toBeInTheDocument()
    expect(screen.getByText(t.files.none)).toBeInTheDocument()

    await user.upload(screen.getByLabelText('CV (PDF)'), new File(['x'], 'cv.pdf', { type: 'application/pdf' }))
    expect(onChange).toHaveBeenCalled()
    expect(await axeViolations(container)).toEqual([])
  })

  it('visar namnet på vald fil', () => {
    render(<FileInput id="cv" label="CV" accept="application/pdf" fileName="anna.pdf" onChange={() => {}} />)
    expect(screen.getByText('anna.pdf')).toBeInTheDocument()
  })
})
