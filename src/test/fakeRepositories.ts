import { vi } from 'vitest'
import type { CandidateListItem, JobWithCount, Repositories } from '@/data/repositories'
import type { BoardCard } from '@/domain/board'
import { countStages } from '@/domain/overview'
import { cvObjectPath } from '@/domain/cv'
import type { Activity, AiSummary, Application, Candidate, Company, Job, ProfileWithCompany } from '@/lib/types'

// Minnesbaserade repositories för komponenttester. Varje metod är en vi.fn så att
// testerna kan kontrollera anrop, och datan ligger i vanliga arrayer.

export const COMPANY: Company = { id: 'company-1', name: 'Testbolaget AB', created_at: '2026-11-24T10:00:00Z' }

/** Det som den fejkade utläsningen av ett CV svarar (spec 002). */
export const FAKE_CV_EXTRACTION = {
  full_name: 'Elias Nyberg',
  email: 'elias.nyberg@example.com',
  phone: '070-174 06 24',
  linkedin_url: 'https://linkedin.com/in/elias-nyberg-exempel',
  summary: 'Backendutvecklare med fem års erfarenhet av C# och .NET.',
}

/** Det som den fejkade AI-bedömningen sparar. */
export const FAKE_AI_SUMMARY: AiSummary = {
  summary: 'Stark matchning mot kraven på Python och SQL.',
  strengths: ['Fyra års erfarenhet av Python', 'Byggt modeller i produktion'],
  gaps: ['Ingen erfarenhet av Azure'],
  model: 'claude-opus-5-5',
  scored_at: '2026-11-25T12:00:00Z',
}

let counter = 0
const nextId = (prefix: string) => `${prefix}-${++counter}`

export function makeJob(overrides: Partial<Job> = {}): Job {
  return {
    id: nextId('job'),
    company_id: COMPANY.id,
    title: 'Utvecklare',
    description: null,
    location: null,
    status: 'open',
    created_at: '2026-11-25T09:00:00Z',
    ...overrides,
  }
}

export function makeCandidate(overrides: Partial<Candidate> = {}): Candidate {
  return {
    id: nextId('cand'),
    company_id: COMPANY.id,
    full_name: 'Anna Andersson',
    email: null,
    phone: null,
    linkedin_url: null,
    notes: null,
    cv_path: null,
    created_at: '2026-11-25T09:00:00Z',
    updated_at: new Date().toISOString(),
    ...overrides,
  }
}

export function makeApplication(
  overrides: Partial<Application> & Pick<Application, 'candidate_id' | 'job_id'>,
): Application {
  return {
    id: nextId('app'),
    company_id: COMPANY.id,
    stage: 'new',
    position: 0,
    ai_score: null,
    ai_summary: null,
    created_at: '2026-11-25T09:00:00Z',
    updated_at: '2026-11-25T09:00:00Z',
    ...overrides,
  }
}

export type FakeData = {
  jobs: Job[]
  candidates: Candidate[]
  applications: Application[]
  activities: Activity[]
  companies: Company[]
  users: ProfileWithCompany[]
}

export function createFakeRepositories(seed: Partial<FakeData> = {}) {
  const data: FakeData = {
    jobs: [],
    candidates: [],
    applications: [],
    activities: [],
    companies: [COMPANY],
    users: [],
    ...seed,
  }

  // Simulerar realtidshändelser från databasen.
  const listeners = new Set<() => void>()
  const emitChange = () => listeners.forEach((listener) => listener())

  const repos: Repositories = {
    jobs: {
      list: vi.fn(async (companyId: string): Promise<JobWithCount[]> =>
        data.jobs
          .filter((j) => j.company_id === companyId)
          .map((j) => {
            const stages = data.applications.filter((a) => a.job_id === j.id).map((a) => a.stage)
            return { ...j, candidateCount: stages.length, stageCounts: countStages(stages) }
          }),
      ),
      create: vi.fn(async (companyId, values) => {
        const job = makeJob({ ...values, company_id: companyId })
        data.jobs.push(job)
        return job
      }),
      update: vi.fn(async (id, values) => {
        Object.assign(
          data.jobs.find((j) => j.id === id)!,
          values,
        )
      }),
      setStatus: vi.fn(async (id, status) => {
        data.jobs.find((j) => j.id === id)!.status = status
      }),
    },
    candidates: {
      list: vi.fn(async (companyId: string): Promise<CandidateListItem[]> =>
        data.candidates
          .filter((c) => c.company_id === companyId)
          .map((c) => ({
            ...c,
            applications: data.applications
              .filter((a) => a.candidate_id === c.id)
              .map(({ job_id, stage, updated_at, ai_score }) => ({ job_id, stage, updated_at, ai_score })),
          })),
      ),
      get: vi.fn(async (id) => data.candidates.find((c) => c.id === id) ?? null),
      create: vi.fn(async (companyId, values) => {
        const candidate = makeCandidate({ ...values, company_id: companyId })
        data.candidates.push(candidate)
        return candidate
      }),
      update: vi.fn(async (id, values) => {
        Object.assign(
          data.candidates.find((c) => c.id === id)!,
          values,
        )
      }),
      setCvPath: vi.fn(async (id, path) => {
        data.candidates.find((c) => c.id === id)!.cv_path = path
      }),
      remove: vi.fn(async (id) => {
        data.candidates = data.candidates.filter((c) => c.id !== id)
        data.applications = data.applications.filter((a) => a.candidate_id !== id)
      }),
    },
    cvs: {
      upload: vi.fn(async (companyId: string, candidateId: string, file: File) =>
        cvObjectPath(companyId, candidateId, nextId('file'), file.name),
      ),
      remove: vi.fn(async () => {}),
      openUrl: vi.fn(async (path: string) => `https://storage.test/signed/${path}`),
      parse: vi.fn(async () => ({ ...FAKE_CV_EXTRACTION })),
    },
    applications: {
      listForBoard: vi.fn(async (companyId: string): Promise<BoardCard[]> =>
        data.applications
          .filter((a) => a.company_id === companyId)
          .map((a) => ({
            id: a.id,
            candidate_id: a.candidate_id,
            job_id: a.job_id,
            stage: a.stage,
            position: a.position,
            candidate_name: data.candidates.find((c) => c.id === a.candidate_id)?.full_name ?? '',
            job_title: data.jobs.find((j) => j.id === a.job_id)?.title ?? '',
            ai_score: a.ai_score,
            has_cv: Boolean(data.candidates.find((c) => c.id === a.candidate_id)?.cv_path),
          })),
      ),
      // Samma beteende som move_application i databasen: lägg kortet på plats och numrera om.
      move: vi.fn(async (id, stage, index) => {
        const moving = data.applications.find((a) => a.id === id)!
        const column = data.applications
          .filter((a) => a.company_id === moving.company_id && a.stage === stage && a.id !== id)
          .sort((a, b) => a.position - b.position)
        column.splice(Math.max(0, Math.min(index, column.length)), 0, moving)
        moving.stage = stage
        column.forEach((a, i) => (a.position = i + 1))
      }),
      subscribe: vi.fn((_companyId: string, onChange: () => void) => {
        listeners.add(onChange)
        return () => listeners.delete(onChange)
      }),
      listForCandidate: vi.fn(async (candidateId) => data.applications.filter((a) => a.candidate_id === candidateId)),
      create: vi.fn(async ({ companyId, candidateId, jobId }) => {
        data.applications.push(makeApplication({ company_id: companyId, candidate_id: candidateId, job_id: jobId }))
      }),
      setStage: vi.fn(async (id, stage) => {
        data.applications.find((a) => a.id === id)!.stage = stage
      }),
      remove: vi.fn(async (id) => {
        data.applications = data.applications.filter((a) => a.id !== id)
      }),
      scoreCv: vi.fn(async (id) => {
        Object.assign(
          data.applications.find((a) => a.id === id)!,
          { ai_score: 8, ai_summary: FAKE_AI_SUMMARY },
        )
        emitChange()
      }),
    },
    activities: {
      listForCandidate: vi.fn(async (candidateId) => data.activities.filter((a) => a.candidate_id === candidateId)),
      listAllForCandidate: vi.fn(async (candidateId) => data.activities.filter((a) => a.candidate_id === candidateId)),
    },
    companies: {
      list: vi.fn(async () => data.companies),
      listWithStats: vi.fn(async () =>
        data.companies.map((c) => ({
          ...c,
          userCount: data.users.filter((u) => u.company_id === c.id).length,
          jobCount: data.jobs.filter((j) => j.company_id === c.id).length,
          candidateCount: data.candidates.filter((x) => x.company_id === c.id).length,
        })),
      ),
      get: vi.fn(async (id) => data.companies.find((c) => c.id === id) ?? null),
    },
    admin: {
      listUsers: vi.fn(async () => data.users),
      createUser: vi.fn(async () => {}),
      setPassword: vi.fn(async () => {}),
    },
  }

  return { repos, data, emitChange }
}
