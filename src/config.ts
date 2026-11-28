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

/**
 * Automatisk utloggning (GDPR art. 32, skydd på delade datorer). Varningen visas
 * IDLE_WARNING_SECONDS före utloggningen så att man hinner förlänga (WCAG 2.2.1).
 */
export const IDLE_TIMEOUT_MINUTES = 30
export const IDLE_WARNING_SECONDS = 60

/** localStorage-nyckel för senaste aktivitet; delas av alla flikar så att de loggas ut samtidigt. */
export const LAST_ACTIVITY_STORAGE_KEY = 'mini-ats:last-activity'

/** Aktivitet skrivs till lagringen högst så här ofta, så att varje musrörelse inte blir en skrivning. */
export const ACTIVITY_WRITE_INTERVAL_MS = 5_000

/** localStorage-nyckel för varför man senast loggades ut; visas på inloggningssidan. */
export const SIGN_OUT_REASON_STORAGE_KEY = 'mini-ats:sign-out-reason'

/** Så många kort visas per kolumn på tavlan innan "Visa fler"; resten visas på begäran. */
export const BOARD_COLUMN_PAGE_SIZE = 20

/** CV-filer (spec 001). Samma gräns och typ som bucketen i migrationen 20261127090000_cv_storage. */
export const CV_BUCKET = 'cvs'
export const CV_MAX_MB = 5
export const CV_MAX_BYTES = CV_MAX_MB * 1024 * 1024
export const CV_MIME_TYPE = 'application/pdf'
/** Hur länge en länk för att öppna ett CV gäller. Kort, eftersom filen innehåller personuppgifter. */
export const CV_URL_TTL_SECONDS = 60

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
