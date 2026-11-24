import { describe, expect, it } from 'vitest'
import { MIN_PASSWORD_LENGTH, validateCreateUser } from './validate'

const valid = {
  email: 'Ny@Kund.se ',
  password: 'langtlosen',
  full_name: ' Ny Kund ',
  role: 'customer',
  company_name: ' Bolaget ',
}

describe('validateCreateUser', () => {
  it('normaliserar ett giltigt kundkonto med nytt företag', () => {
    expect(validateCreateUser(valid)).toEqual({
      ok: true,
      value: {
        email: 'ny@kund.se',
        password: 'langtlosen',
        full_name: 'Ny Kund',
        role: 'customer',
        company: { kind: 'new', name: 'Bolaget' },
      },
    })
  })

  it('tar ett befintligt företag före nytt namn', () => {
    const id = '7d3a1f0e-2b8c-4c5d-9e6f-0a1b2c3d4e5f'
    const result = validateCreateUser({ ...valid, company_id: id })
    expect(result.ok && result.value.company).toEqual({ kind: 'existing', id })
  })

  it('ger admin inget företag även om ett skickas med', () => {
    const result = validateCreateUser({ ...valid, role: 'admin' })
    expect(result.ok && result.value.company).toBeNull()
  })

  it.each([
    ['saknad kropp', null],
    ['ogiltig e-post', { ...valid, email: 'nej' }],
    ['för kort lösenord', { ...valid, password: 'x'.repeat(MIN_PASSWORD_LENGTH - 1) }],
    ['okänd roll', { ...valid, role: 'superadmin' }],
    ['kund utan företag', { ...valid, company_name: '  ' }],
    ['företags-id som inte är ett uuid', { ...valid, company_id: "1' or 1=1" }],
    ['icke-sträng i fält', { ...valid, email: 42 }],
  ])('avvisar %s', (_name, input) => {
    expect(validateCreateUser(input).ok).toBe(false)
  })
})
