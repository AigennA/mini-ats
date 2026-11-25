import { describe, expect, it } from 'vitest'
import { cvDisplayName, cvObjectPath, validateCvFile } from './cv'
import { CV_MAX_BYTES } from '@/config'
import { t } from '@/i18n/sv'

const pdf = (size = 1000, type = 'application/pdf') => ({ size, type })

describe('validateCvFile', () => {
  it('godtar en PDF inom gränsen', () => {
    expect(validateCvFile(pdf())).toBeNull()
    expect(validateCvFile(pdf(CV_MAX_BYTES))).toBeNull()
  })

  it('avvisar andra filtyper', () => {
    expect(validateCvFile(pdf(1000, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'))).toBe(
      t.cv.errors.notPdf,
    )
    expect(validateCvFile(pdf(1000, ''))).toBe(t.cv.errors.notPdf)
  })

  it('avvisar för stora och tomma filer', () => {
    expect(validateCvFile(pdf(CV_MAX_BYTES + 1))).toBe(t.cv.errors.tooLarge)
    expect(validateCvFile(pdf(0))).toBe(t.cv.errors.empty)
  })
})

describe('cvObjectPath', () => {
  it('lägger filen i företagets och kandidatens mapp, som lagringsreglerna kräver', () => {
    expect(cvObjectPath('co', 'cand', 'abc', 'Mitt CV.pdf')).toBe('co/cand/abc_mitt-cv.pdf')
  })

  it('tar bort tecken som inte hör hemma i en sökväg och kortar långa namn', () => {
    expect(cvObjectPath('co', 'cand', 'abc', '../../Åsa Öberg CV (2026).PDF')).toBe('co/cand/abc_asa-oberg-cv-2026.pdf')
    const path = cvObjectPath('co', 'cand', 'abc', `${'x'.repeat(200)}.pdf`)
    expect(path.split('/').at(-1)!.length).toBeLessThanOrEqual(64)
  })

  it('ger ett namn även när originalnamnet saknas', () => {
    expect(cvObjectPath('co', 'cand', 'abc', '.pdf')).toBe('co/cand/abc_cv.pdf')
  })
})

describe('cvDisplayName', () => {
  it('visar filnamnet utan id, även när id:t innehåller bindestreck som ett uuid', () => {
    expect(cvDisplayName('co/cand/3f2a-11b4_mitt-cv.pdf')).toBe('mitt-cv.pdf')
    expect(cvDisplayName('co/cand/abc_mitt-cv.pdf')).toBe('mitt-cv.pdf')
  })
})
