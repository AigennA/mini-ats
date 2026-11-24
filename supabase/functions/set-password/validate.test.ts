import { describe, expect, it } from 'vitest'
import { canSetPasswordFor, validateSetPassword } from './validate'
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from '../_shared/validation'

const userId = '7d3a1f0e-2b8c-4c5d-9e6f-0a1b2c3d4e5f'

describe('validateSetPassword', () => {
  it('godtar ett användar-id och ett tillräckligt långt lösenord', () => {
    expect(validateSetPassword({ user_id: userId, password: 'nyttlosen' })).toEqual({
      ok: true,
      value: { user_id: userId, password: 'nyttlosen' },
    })
  })

  it.each([
    ['saknad kropp', null],
    ['saknat användar-id', { password: 'nyttlosen' }],
    ['användar-id som inte är ett uuid', { user_id: "x' or 1=1", password: 'nyttlosen' }],
    ['för kort lösenord', { user_id: userId, password: 'x'.repeat(MIN_PASSWORD_LENGTH - 1) }],
    ['lösenord som inte är text', { user_id: userId, password: 12345678 }],
    ['för långt lösenord', { user_id: userId, password: 'x'.repeat(MAX_PASSWORD_LENGTH + 1) }],
  ])('avvisar %s', (_name, input) => {
    expect(validateSetPassword(input).ok).toBe(false)
  })
})

describe('canSetPasswordFor', () => {
  const caller = 'aaaaaaaa-0000-4000-8000-000000000001'
  const other = 'aaaaaaaa-0000-4000-8000-000000000002'

  it('tillåter att byta lösenord för en kund', () => {
    expect(canSetPasswordFor(caller, { id: other, role: 'customer' })).toEqual({ ok: true })
  })

  it('tillåter en admin att byta sitt eget lösenord', () => {
    expect(canSetPasswordFor(caller, { id: caller, role: 'admin' })).toEqual({ ok: true })
  })

  it('stoppar en admin från att byta en annan admins lösenord', () => {
    expect(canSetPasswordFor(caller, { id: other, role: 'admin' })).toEqual({ ok: false, status: 403 })
  })

  it('säger att användaren saknas', () => {
    expect(canSetPasswordFor(caller, null)).toEqual({ ok: false, status: 404 })
  })
})
