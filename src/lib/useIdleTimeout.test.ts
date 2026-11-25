import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useIdleTimeout } from './useIdleTimeout'
import { readLastActivity, writeLastActivity } from './idle'

const TIMEOUT = 10_000
const WARNING = 3_000

const setup = (enabled = true) => {
  const onTimeout = vi.fn()
  const hook = renderHook(
    ({ on }) => useIdleTimeout({ enabled: on, timeoutMs: TIMEOUT, warningMs: WARNING, onTimeout }),
    {
      initialProps: { on: enabled },
    },
  )
  return { ...hook, onTimeout }
}

const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms))

describe('useIdleTimeout', () => {
  beforeEach(() => vi.useFakeTimers({ now: 0 }))
  afterEach(() => vi.useRealTimers())

  it('varnar före utloggningen och loggar ut när tiden är slut', () => {
    const { result, onTimeout } = setup()
    expect(result.current.warning).toBe(false)

    advance(TIMEOUT - WARNING)
    expect(result.current.warning).toBe(true)
    expect(result.current.secondsLeft).toBe(3)

    advance(WARNING)
    expect(onTimeout).toHaveBeenCalledTimes(1)
  })

  it('börjar om när användaren gör något', () => {
    const { result, onTimeout } = setup()
    advance(TIMEOUT - WARNING - 1_000)
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown'))
    })
    advance(TIMEOUT - WARNING - 1_000)
    expect(result.current.warning).toBe(false)
    expect(onTimeout).not.toHaveBeenCalled()
  })

  it('stänger inte varningen av en musrörelse, bara av ett aktivt val', () => {
    const { result } = setup()
    advance(TIMEOUT - WARNING)
    act(() => {
      window.dispatchEvent(new MouseEvent('mousemove'))
    })
    advance(1_000)
    expect(result.current.warning).toBe(true)

    act(() => result.current.stayActive())
    expect(result.current.warning).toBe(false)
  })

  it('följer aktivitet i andra flikar via lagringen', () => {
    const { result, onTimeout } = setup()
    advance(TIMEOUT - WARNING)
    expect(result.current.warning).toBe(true)

    writeLastActivity(Date.now())
    advance(1_000)
    expect(result.current.warning).toBe(false)
    expect(onTimeout).not.toHaveBeenCalled()
  })

  it('loggar ut direkt om senaste aktiviteten redan är för gammal, t.ex. efter sömnläge', () => {
    writeLastActivity(-TIMEOUT)
    const { onTimeout } = setup()
    advance(1_000)
    expect(onTimeout).toHaveBeenCalledTimes(1)
  })

  it('gör ingenting när den är avstängd', () => {
    const { onTimeout } = setup(false)
    advance(TIMEOUT * 2)
    expect(onTimeout).not.toHaveBeenCalled()
    expect(readLastActivity()).toBeNull()
  })
})
