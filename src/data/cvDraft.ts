import type { CandidateInput } from '@/domain/candidates'
import type { CvExtraction } from '@/domain/cv'

/** Ett utkast till ny kandidat, ifyllt av AI från ett CV. Sparas först när rekryteraren sparar. */
export type CvDraft = { values: CandidateInput; cv: File }

export function draftFromExtraction(extraction: CvExtraction, cv: File): CvDraft {
  return {
    cv,
    values: {
      full_name: extraction.full_name,
      email: extraction.email,
      phone: extraction.phone,
      linkedin_url: extraction.linkedin_url,
      notes: extraction.summary,
    },
  }
}

// Tavlan lämnar utkastet här och går till Kandidater-sidan, som öppnar formuläret med det.
// Bara i minnet: CV-filen och uppgifterna lämnar aldrig fliken och försvinner vid omladdning.
let pending: CvDraft | null = null

export const saveCvDraft = (draft: CvDraft) => {
  pending = draft
}
export const peekCvDraft = () => pending
export const clearCvDraft = () => {
  pending = null
}
