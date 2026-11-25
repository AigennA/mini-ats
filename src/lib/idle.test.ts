import { describe, expect, it } from 'vitest'
import { LAST_ACTIVITY_STORAGE_KEY } from '@/config'
import { clearLastActivity, idlePhase, readLastActivity, writeLastActivity } from './idle'

const TIMEOUT = 30 * 60_000
const WARNING = 60_000
const START = 1_000_000

describe('idlePhase', () => {
  it('är aktiv före varningen', () => {
    expect(idlePhase(START, START + TIMEOUT - WARNING - 1, TIMEOUT, WARNING)).toEqual({ phase: 'active' })
  })

  it('varnar under den sista minuten och räknar sekunder uppåt avrundat', () => {
    expect(idlePhase(START, START + TIMEOUT - WARNING, TIMEOUT, WARNING)).toEqual({ phase: 'warning', secondsLeft: 60 })
    expect(idlePhase(START, START + TIMEOUT - 1_500, TIMEOUT, WARNING)).toEqual({ phase: 'warning', secondsLeft: 2 })
  })

  it('har gått ut när tiden är slut, också efter att datorn har sovit', () => {
    expect(idlePhase(START, START + TIMEOUT, TIMEOUT, WARNING)).toEqual({ phase: 'expired' })
    expect(idlePhase(START, START + 5 * TIMEOUT, TIMEOUT, WARNING)).toEqual({ phase: 'expired' })
  })
})

describe('senaste aktivitet i lagringen', () => {
  it('sparas, läses och rensas', () => {
    expect(readLastActivity()).toBeNull()
    writeLastActivity(START)
    expect(readLastActivity()).toBe(START)
    clearLastActivity()
    expect(readLastActivity()).toBeNull()
  })

  it('ignorerar ett värde som inte är ett tal', () => {
    localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, 'trasigt')
    expect(readLastActivity()).toBeNull()
  })
})
