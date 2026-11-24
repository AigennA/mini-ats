// Samlade inställningar. Inga magiska värden ute i komponenterna.

export const LOCALE = 'sv-SE'

/** Supportadress från miljön (VITE_SUPPORT_EMAIL); null om den inte är satt. */
export const SUPPORT_EMAIL: string | null = import.meta.env.VITE_SUPPORT_EMAIL?.trim() || null

/** GDPR (art. 5, lagringsminimering): kandidater utan aktivitet så här länge flaggas för radering. */
export const RETENTION_MONTHS = 12

/** Hur många historikrader som hämtas per kandidat. */
export const ACTIVITY_LIMIT = 50

/** sessionStorage-nyckel för "agera som kund". */
export const ACTING_AS_STORAGE_KEY = 'mini-ats:acting-as'

/** localStorage-nyckel för ljust/mörkt läge. Samma nyckel används i index.html före första rendering. */
export const THEME_STORAGE_KEY = 'mini-ats:theme'

/** localStorage-nyckel för vald vy på jobbsidan (kort eller lista). */
export const JOBS_VIEW_STORAGE_KEY = 'mini-ats:jobs-view'

/** Samma minimilängd som Edge Functionen kräver; en källa för båda. */
export { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from '../supabase/functions/_shared/validation'

export const ROUTES = {
  login: '/login',
  privacy: '/integritet',
  contact: '/kontakt',
  board: '/board',
  jobs: '/jobs',
  candidates: '/candidates',
  admin: '/admin',
} as const

/** Query-parametrar som gör filter och öppen kandidat delbara via länk. */
export const QUERY = {
  job: 'job',
  candidate: 'candidate',
  /** Öppnar formuläret för att skapa något nytt direkt (t.ex. från tavlans tomma läge). */
  create: 'new',
} as const
