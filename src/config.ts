// Samlade inställningar. Inga magiska värden ute i komponenterna.

export const LOCALE = 'sv-SE'

/** Hur många historikrader som hämtas per kandidat. */
export const ACTIVITY_LIMIT = 50

/** sessionStorage-nyckel för "agera som kund". */
export const ACTING_AS_STORAGE_KEY = 'mini-ats:acting-as'

/** localStorage-nyckel för ljust/mörkt läge. Samma nyckel används i index.html före första rendering. */
export const THEME_STORAGE_KEY = 'mini-ats:theme'

/** Samma minimilängd som Edge Functionen kräver; en källa för båda. */
export { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from '../supabase/functions/_shared/validation'

export const ROUTES = {
  login: '/login',
  board: '/board',
  jobs: '/jobs',
  candidates: '/candidates',
  admin: '/admin',
} as const

/** Query-parametrar som gör filter och öppen kandidat delbara via länk. */
export const QUERY = {
  job: 'job',
  candidate: 'candidate',
} as const
