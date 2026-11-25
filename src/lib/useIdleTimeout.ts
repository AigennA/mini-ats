import { useCallback, useEffect, useRef, useState } from 'react'
import { ACTIVITY_WRITE_INTERVAL_MS } from '@/config'
import { idlePhase, readLastActivity, writeLastActivity, type IdlePhase } from './idle'

// Det som räknas som att användaren är vid datorn. Lyssnas i capture-fasen så att
// också scroll i inre ytor (som tavlan) kommer med.
const ACTIVITY_EVENTS = ['pointerdown', 'mousemove', 'keydown', 'wheel', 'scroll', 'touchstart'] as const
const TICK_MS = 1_000

const samePhase = (a: IdlePhase, b: IdlePhase) =>
  a.phase === b.phase && (a.phase !== 'warning' || (b.phase === 'warning' && a.secondsLeft === b.secondsLeft))

type Options = {
  enabled: boolean
  timeoutMs: number
  warningMs: number
  onTimeout: () => void
}

/**
 * Räknar tid utan aktivitet. Senaste aktiviteten ligger i localStorage, så alla
 * flikar delar samma klocka: aktivitet i en flik håller de andra inloggade.
 * Under varningen räknas inte musrörelser; man måste välja att stanna (stayActive).
 */
export function useIdleTimeout({ enabled, timeoutMs, warningMs, onTimeout }: Options) {
  const [state, setState] = useState<IdlePhase>({ phase: 'active' })
  const phaseRef = useRef<IdlePhase['phase']>('active')
  const lastWriteRef = useRef(0)
  const onTimeoutRef = useRef(onTimeout)

  useEffect(() => {
    onTimeoutRef.current = onTimeout
  }, [onTimeout])

  const stayActive = useCallback(() => {
    const now = Date.now()
    lastWriteRef.current = now
    writeLastActivity(now)
    phaseRef.current = 'active'
    setState({ phase: 'active' })
  }, [])

  useEffect(() => {
    if (!enabled) return
    if (readLastActivity() === null) writeLastActivity(Date.now())

    const onActivity = () => {
      if (phaseRef.current !== 'active') return
      const now = Date.now()
      if (now - lastWriteRef.current < ACTIVITY_WRITE_INTERVAL_MS) return
      lastWriteRef.current = now
      writeLastActivity(now)
    }

    const tick = () => {
      const next = idlePhase(readLastActivity() ?? Date.now(), Date.now(), timeoutMs, warningMs)
      phaseRef.current = next.phase
      setState((prev) => (samePhase(prev, next) ? prev : next))
      if (next.phase === 'expired') {
        clearInterval(timer)
        onTimeoutRef.current()
      }
    }

    const timer = setInterval(tick, TICK_MS)
    for (const event of ACTIVITY_EVENTS) window.addEventListener(event, onActivity, { capture: true, passive: true })
    return () => {
      clearInterval(timer)
      for (const event of ACTIVITY_EVENTS) window.removeEventListener(event, onActivity, { capture: true })
    }
  }, [enabled, timeoutMs, warningMs])

  return {
    warning: state.phase === 'warning',
    secondsLeft: state.phase === 'warning' ? state.secondsLeft : 0,
    stayActive,
  }
}
