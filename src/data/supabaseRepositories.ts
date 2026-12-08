import { FunctionsHttpError, type SupabaseClient } from '@supabase/supabase-js'
import { ACTIVITY_LIMIT, CV_BUCKET, CV_MIME_TYPE, CV_URL_TTL_SECONDS } from '@/config'
import { cvObjectPath, type CvExtraction } from '@/domain/cv'
import { toBase64 as bytesToBase64 } from '../../supabase/functions/_shared/pdf'
import type { Activity, Application, Candidate, Company, Job, ProfileWithCompany, Stage } from '@/lib/types'
import type { BoardCard } from '@/domain/board'
import { countStages } from '@/domain/overview'
import { RepositoryError, type CandidateListItem, type JobWithCount, type Repositories } from './repositories'

// Supabase-implementationen av repositories. Behörighet avgörs av RLS i databasen;
// company_id skickas med uttryckligen så att en admin som agerar som kund skriver till rätt kund.

const JOB_COLUMNS = 'id, company_id, title, description, location, status, created_at'
const CANDIDATE_COLUMNS =
  'id, company_id, full_name, email, phone, linkedin_url, notes, cv_path, created_at, updated_at'
const APPLICATION_COLUMNS =
  'id, company_id, candidate_id, job_id, stage, position, ai_score, ai_summary, created_at, updated_at'
const ACTIVITY_COLUMNS = 'id, candidate_id, job_id, type, from_stage, to_stage, actor_name, created_at'

type Result<T> = { data: T | null; error: { message: string } | null }

/** Största värdet för Postgres integer; move_application begränsar ändå till kolumnens längd. */
const MAX_COLUMN_INDEX = 2_147_483_647
const clampIndex = (index: number) => Math.max(0, Math.min(Math.trunc(index), MAX_COLUMN_INDEX))

type BoardRow = Pick<BoardCard, 'id' | 'candidate_id' | 'job_id' | 'stage' | 'position' | 'ai_score'> & {
  candidate: { full_name: string; cv_path: string | null } | null
  job: { title: string } | null
}

function unwrap<T>({ data, error }: Result<T>): T {
  if (error) throw new RepositoryError(error.message)
  return data as T
}

function check({ error }: { error: { message: string } | null }): void {
  if (error) throw new RepositoryError(error.message)
}

// För update/delete: PostgREST svarar utan fel även när RLS döljer raden eller den redan är borta.
// Kräv att minst en rad påverkades, så att gränssnittet inte visar "sparat" för ingenting.
function affected(result: Result<{ id: string }[]>): void {
  if (unwrap(result).length === 0) throw new RepositoryError('Raden finns inte eller får inte ändras')
}

// Edge Functions svarar med { error } i kroppen, skrivet för användaren; använd den texten.
// Övriga fel (nätverk, relä) får ett tomt meddelande så att formuläret visar sin svenska standardtext.
async function functionError(error: unknown): Promise<RepositoryError> {
  if (error instanceof FunctionsHttpError) {
    try {
      const body = await error.context.json()
      if (typeof body?.error === 'string') return new RepositoryError(body.error)
    } catch {
      // faller tillbaka nedan
    }
  }
  console.error('Edge Function-anrop misslyckades', error)
  return new RepositoryError('')
}

export function createSupabaseRepositories(db: SupabaseClient): Repositories {
  return {
    companies: {
      list: async () => unwrap<Company[]>(await db.from('companies').select('id, name, created_at').order('name')),
      listWithStats: async () => {
        const rows = unwrap<
          (Company & { profiles: { count: number }[]; jobs: { count: number }[]; candidates: { count: number }[] })[]
        >(
          await db
            .from('companies')
            .select('id, name, created_at, profiles(count), jobs(count), candidates(count)')
            .order('name'),
        )
        return rows.map(({ profiles, jobs, candidates, ...company }) => ({
          ...company,
          userCount: profiles[0]?.count ?? 0,
          jobCount: jobs[0]?.count ?? 0,
          candidateCount: candidates[0]?.count ?? 0,
        }))
      },
      get: async (id) =>
        unwrap<Company | null>(await db.from('companies').select('id, name, created_at').eq('id', id).maybeSingle()),
    },

    jobs: {
      list: async (companyId) => {
        // Stegen hämtas per ansökan och räknas här, så att varje jobb kan visa sin process.
        const rows = unwrap<(Job & { applications: { stage: Stage }[] })[]>(
          await db
            .from('jobs')
            .select(`${JOB_COLUMNS}, applications(stage)`)
            .eq('company_id', companyId)
            .order('created_at', { ascending: false }),
        )
        return rows.map(({ applications, ...job }): JobWithCount => ({
          ...job,
          candidateCount: applications.length,
          stageCounts: countStages(applications.map((a) => a.stage)),
        }))
      },
      create: async (companyId, values) =>
        unwrap<Job>(
          await db
            .from('jobs')
            .insert({ ...values, company_id: companyId })
            .select(JOB_COLUMNS)
            .single(),
        ),
      update: async (id, values) => affected(await db.from('jobs').update(values).eq('id', id).select('id')),
      setStatus: async (id, status) => affected(await db.from('jobs').update({ status }).eq('id', id).select('id')),
    },

    candidates: {
      list: async (companyId) =>
        unwrap<CandidateListItem[]>(
          await db
            .from('candidates')
            .select(`${CANDIDATE_COLUMNS}, applications(job_id, stage, updated_at, ai_score)`)
            .eq('company_id', companyId)
            .order('created_at', { ascending: false }),
        ),
      get: async (id) =>
        unwrap<Candidate | null>(await db.from('candidates').select(CANDIDATE_COLUMNS).eq('id', id).maybeSingle()),
      create: async (companyId, values) =>
        unwrap<Candidate>(
          await db
            .from('candidates')
            .insert({ ...values, company_id: companyId })
            .select(CANDIDATE_COLUMNS)
            .single(),
        ),
      update: async (id, values) => affected(await db.from('candidates').update(values).eq('id', id).select('id')),
      setCvPath: async (id, path) =>
        affected(await db.from('candidates').update({ cv_path: path }).eq('id', id).select('id')),
      remove: async (id) => affected(await db.from('candidates').delete().eq('id', id).select('id')),
    },

    cvs: {
      upload: async (companyId, candidateId, file) => {
        const path = cvObjectPath(companyId, candidateId, crypto.randomUUID(), file.name)
        check(await db.storage.from(CV_BUCKET).upload(path, file, { contentType: CV_MIME_TYPE, upsert: false }))
        return path
      },
      remove: async (path) => check(await db.storage.from(CV_BUCKET).remove([path])),
      parse: async (file) => {
        const { data, error } = await db.functions.invoke('parse-cv', {
          body: { pdf_base64: bytesToBase64(new Uint8Array(await file.arrayBuffer())) },
        })
        if (error) throw await functionError(error)
        return data as CvExtraction
      },
      openUrl: async (path) =>
        unwrap<{ signedUrl: string }>(await db.storage.from(CV_BUCKET).createSignedUrl(path, CV_URL_TTL_SECONDS))
          .signedUrl,
    },

    applications: {
      listForBoard: async (companyId) => {
        const result = await db
          .from('applications')
          .select(
            'id, candidate_id, job_id, stage, position, ai_score, candidate:candidates(full_name, cv_path), job:jobs(title)',
          )
          .eq('company_id', companyId)
        // candidate och job är många-till-en; utan genererade typer tror PostgREST att de är listor.
        const rows = unwrap(result) as unknown as BoardRow[]
        return rows.map(({ candidate, job, ...card }): BoardCard => ({
          ...card,
          candidate_name: candidate?.full_name ?? '',
          has_cv: Boolean(candidate?.cv_path),
          job_title: job?.title ?? '',
        }))
      },
      move: async (id, stage, index) =>
        check(await db.rpc('move_application', { p_id: id, p_stage: stage, p_index: clampIndex(index) })),
      subscribe: (companyId, onChange) => {
        // RLS gäller även realtid: en användare får bara INSERT/UPDATE för rader den får läsa.
        // Varje prenumeration får ett eget ämne, så att en ny inte krockar med en som håller på
        // att stängas (t.ex. i StrictMode eller vid snabb navigering).
        // Filter tillämpas inte på DELETE, och raderade rader har bara sitt id, så DELETE lyssnas
        // på separat och utan filter. Det avslöjar inget om andra kunder (bara ett slumpat id).
        const channel = db
          .channel(`applications:${companyId}:${crypto.randomUUID()}`)
          .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'applications', filter: `company_id=eq.${companyId}` },
            () => onChange(),
          )
          .on(
            'postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'applications', filter: `company_id=eq.${companyId}` },
            () => onChange(),
          )
          .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'applications' }, () => onChange())
          .subscribe()
        return () => {
          db.removeChannel(channel)
        }
      },
      listForCandidate: async (candidateId) =>
        unwrap<Application[]>(
          await db.from('applications').select(APPLICATION_COLUMNS).eq('candidate_id', candidateId).order('created_at'),
        ),
      create: async ({ companyId, candidateId, jobId }) =>
        check(
          await db.from('applications').insert({ company_id: companyId, candidate_id: candidateId, job_id: jobId }),
        ),
      // Stegbyte från kandidatpanelen lägger kortet sist i den nya kolumnen, precis som på tavlan.
      setStage: async (id, stage) =>
        check(await db.rpc('move_application', { p_id: id, p_stage: stage, p_index: MAX_COLUMN_INDEX })),
      remove: async (id) => affected(await db.from('applications').delete().eq('id', id).select('id')),
      scoreCv: async (id) => {
        const { error } = await db.functions.invoke('score-cv', { body: { application_id: id } })
        if (error) throw await functionError(error)
      },
    },

    activities: {
      listForCandidate: async (candidateId) =>
        unwrap<Activity[]>(
          await db
            .from('activities')
            .select(ACTIVITY_COLUMNS)
            .eq('candidate_id', candidateId)
            .order('created_at', { ascending: false })
            .limit(ACTIVITY_LIMIT),
        ),
      listAllForCandidate: async (candidateId) =>
        unwrap<Activity[]>(
          await db
            .from('activities')
            .select(ACTIVITY_COLUMNS)
            .eq('candidate_id', candidateId)
            .order('created_at', { ascending: true }),
        ),
    },

    admin: {
      // company är en många-till-en-relation, men PostgREST:s typer kan inte veta det utan genererade typer.
      listUsers: async () => {
        const result = await db
          .from('profiles')
          .select('id, role, company_id, full_name, email, created_at, company:companies(id, name)')
          .order('created_at', { ascending: false })
        return unwrap(result) as unknown as ProfileWithCompany[]
      },
      createUser: async (input) => {
        const { error } = await db.functions.invoke('create-user', { body: input })
        if (error) throw await functionError(error)
      },
      setPassword: async (userId, password) => {
        const { error } = await db.functions.invoke('set-password', { body: { user_id: userId, password } })
        if (error) throw await functionError(error)
      },
    },
  }
}
