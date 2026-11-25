export type Role = 'admin' | 'customer'

export type Profile = {
  id: string
  role: Role
  company_id: string | null
  full_name: string | null
  email: string | null
}

export type Company = {
  id: string
  name: string
  created_at: string
}

export type ProfileWithCompany = Profile & {
  created_at: string
  company: Pick<Company, 'id' | 'name'> | null
}

export type JobStatus = 'open' | 'closed'

export type Job = {
  id: string
  company_id: string
  title: string
  description: string | null
  location: string | null
  status: JobStatus
  created_at: string
}

export type Candidate = {
  id: string
  company_id: string
  full_name: string
  email: string | null
  phone: string | null
  linkedin_url: string | null
  notes: string | null
  cv_path: string | null
  created_at: string
  updated_at: string
}

export const STAGES = ['new', 'contacted', 'interview', 'offer', 'hired', 'rejected'] as const
export type Stage = (typeof STAGES)[number]

export type Application = {
  id: string
  company_id: string
  candidate_id: string
  job_id: string
  stage: Stage
  position: number
  ai_score: number | null
  ai_summary: AiSummary | null
  created_at: string
  updated_at: string
}

/** Sparas av Edge Functionen score-cv (spec 001). */
export type AiSummary = {
  summary: string
  strengths: string[]
  gaps: string[]
  model: string
  scored_at: string
}

export type ActivityType = 'candidate_created' | 'application_created' | 'stage_changed'

export type Activity = {
  id: string
  candidate_id: string
  job_id: string | null
  type: ActivityType
  from_stage: Stage | null
  to_stage: Stage | null
  actor_name: string | null
  created_at: string
}
