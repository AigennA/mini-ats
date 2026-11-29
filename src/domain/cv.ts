import { CV_MAX_BYTES, CV_MIME_TYPE } from '@/config'
import { t } from '@/i18n/sv'

/** Kontroll i webbläsaren. Bucketen kontrollerar typ och storlek igen, och AI-funktionen filens innehåll. */
export function validateCvFile(file: { type: string; size: number }): string | null {
  if (file.type !== CV_MIME_TYPE) return t.cv.errors.notPdf
  if (file.size === 0) return t.cv.errors.empty
  if (file.size > CV_MAX_BYTES) return t.cv.errors.tooLarge
  return null
}

/** Uppgifter som Edge Functionen parse-cv läste ut ur ett CV (spec 002). Tom sträng = hittades inte. */
export type CvExtraction = { full_name: string; email: string; phone: string; linkedin_url: string; summary: string }

const MAX_NAME_LENGTH = 64
const ID_SEPARATOR = '_'

// Bara a–z, 0–9, bindestreck och punkt i filnamnet: inga mappar ("../"), mellanslag eller
// tecken som måste kodas i en URL. Å, ä och ö blir a och o.
function safeFileName(original: string): string {
  const base = original
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\.pdf$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${base || 'cv'}.pdf`
}

/** {företag}/{kandidat}/{id}_{namn}.pdf: mapparna är det lagringsreglerna kontrollerar. */
export function cvObjectPath(companyId: string, candidateId: string, uniqueId: string, originalName: string) {
  const prefix = `${uniqueId}${ID_SEPARATOR}`
  const name = safeFileName(originalName)
  const room = MAX_NAME_LENGTH - prefix.length
  const fitted = name.length > room ? `${name.slice(0, room - 4).replace(/-+$/, '')}.pdf` : name
  return `${companyId}/${candidateId}/${prefix}${fitted}`
}

/** Filnamnet som visas för användaren, utan id. */
export function cvDisplayName(path: string): string {
  const file = path.split('/').at(-1) ?? path
  const at = file.indexOf(ID_SEPARATOR)
  return at === -1 ? file : file.slice(at + 1)
}
