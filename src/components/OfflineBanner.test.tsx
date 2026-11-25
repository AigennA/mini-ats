import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import OfflineBanner from './OfflineBanner'
import { t } from '@/i18n/sv'

const setOnline = (online: boolean) => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online)
  act(() => {
    window.dispatchEvent(new Event(online ? 'online' : 'offline'))
  })
}

describe('OfflineBanner', () => {
  afterEach(() => vi.restoreAllMocks())

  it('syns bara när anslutningen är borta och meddelar det till skärmläsare', () => {
    render(<OfflineBanner />)
    const region = screen.getByRole('status')
    expect(region).toBeEmptyDOMElement()

    setOnline(false)
    expect(region).toHaveTextContent(t.offline)

    setOnline(true)
    expect(region).toBeEmptyDOMElement()
  })
})
