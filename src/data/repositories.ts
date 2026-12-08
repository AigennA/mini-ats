// Kontrakten mellan gränssnittet och datakällan. Sidor och komponenter känner bara till
// de här interfacen; Supabase-implementationen finns i ./supabase och kan bytas mot
// fejkade i tester.

import type { BoardCard } from '@/domain/board'
import type { CandidateValues } from '@/domain/candidates'
import type { CvExtraction } from '@/domain/cv'
import type { StageCounts } from '@/domain/overview'
import type { JobValues } from '@/domain/jobs'
import type {
  Activity,
  Application,
  Candidate,
  Company,
  Job,
  JobStatus,
  ProfileWithCompany,
  Role,
  Stage,
} from '@/lib/types'

export class RepositoryError extends Error {}

export type JobWithCount = Job & { candidateCount: number; stageCounts: StageCounts }

export type CompanyWithStats = Company & { userCount: number; jobCount: number; candidateCount: number }

export type CandidateListItem = Candidate & {
  applications: { job_id: string; stage: Stage; updated_at: string; ai_score: number | null }[]
}

export interface JobsRepository {
  list(companyId: string): Promise<JobWithCount[]>
  create(companyId: string, values: JobValues): Promise<Job>
  update(id: string, values: JobValues): Promise<void>
  setStatus(id: string, status: JobStatus): Promise<void>
}

export interface CandidatesRepository {
  list(companyId: string): Promise<CandidateListItem[]>
  get(id: string): Promise<Candidate | null>
  create(companyId: string, values: CandidateValues): Promise<Candidate>
  update(id: string, values: CandidateValues): Promise<void>
  /** Kopplar en uppladdad fil till kandidaten, eller tar bort kopplingen (null). */
  setCvPath(id: string, path: string | null): Promise<void>
  remove(id: string): Promise<void>
}

export interface ApplicationsRepository {
  listForBoard(companyId: string): Promise<BoardCard[]>
  /** Lägger kortet på plats `index` i kolumnen `stage`; databasen numrerar om kolumnen. */
  move(id: string, stage: Stage, index: number): Promise<void>
  /** Anropar onChange när ansökningar för företaget ändras av någon. Returnerar avregistrering. */
  subscribe(companyId: string, onChange: () => void): () => void
  listForCandidate(candidateId: string): Promise<Application[]>
  create(input: { companyId: string; candidateId: string; jobId: string }): Promise<void>
  setStage(id: string, stage: Stage): Promise<void>
  remove(id: string): Promise<void>
  /** AI-bedömning av kandidatens CV mot jobbet (Edge Function score-cv). Felet har en svensk text. */
  scoreCv(id: string): Promise<void>
}

export interface ActivitiesRepository {
  /** Senaste händelserna, för visning (begränsat antal). */
  listForCandidate(candidateId: string): Promise<Activity[]>
  /** Hela historiken i tidsordning, för export (GDPR art. 15). */
  listAllForCandidate(candidateId: string): Promise<Activity[]>
}

export type CreateUserInput = {
  email: string
  password: string
  full_name: string
  role: Role
  company_id?: string
  company_name?: string
}

export interface CompaniesRepository {
  list(): Promise<Company[]>
  /** För administrationen: antal användare, jobb och kandidater per kund. */
  listWithStats(): Promise<CompanyWithStats[]>
  get(id: string): Promise<Company | null>
}

export interface AdminRepository {
  listUsers(): Promise<ProfileWithCompany[]>
  createUser(input: CreateUserInput): Promise<void>
  setPassword(userId: string, password: string): Promise<void>
}

/** CV-filer i den privata bucketen. Sökvägen är {företag}/{kandidat}/{id}_{namn}.pdf. */
export interface CvsRepository {
  /** Laddar upp filen och returnerar sökvägen. */
  upload(companyId: string, candidateId: string, file: File): Promise<string>
  remove(path: string): Promise<void>
  /** En kortlivad länk för att öppna filen. */
  openUrl(path: string): Promise<string>
  /** Läser ut kandidatens uppgifter ur ett CV med AI (Edge Function parse-cv). Sparar ingenting. */
  parse(file: File): Promise<CvExtraction>
}

export type Repositories = {
  companies: CompaniesRepository
  jobs: JobsRepository
  candidates: CandidatesRepository
  cvs: CvsRepository
  applications: ApplicationsRepository
  activities: ActivitiesRepository
  admin: AdminRepository
}
