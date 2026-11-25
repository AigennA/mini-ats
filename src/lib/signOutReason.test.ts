import { describe, expect, it } from 'vitest'
import { SIGN_OUT_REASON_STORAGE_KEY } from '@/config'
import { clearSignOutReason, readSignOutReason, writeSignOutReason } from './signOutReason'

describe('signOutReason', () => {
  it('sparas, läses och rensas', () => {
    expect(readSignOutReason()).toBeNull()
    writeSignOutReason('idle')
    expect(readSignOutReason()).toBe('idle')
    clearSignOutReason()
    expect(readSignOutReason()).toBeNull()
  })

  it('godtar bara kända orsaker', () => {
    localStorage.setItem(SIGN_OUT_REASON_STORAGE_KEY, '<script>')
    expect(readSignOutReason()).toBeNull()
  })
})
