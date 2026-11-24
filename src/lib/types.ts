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

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Admin',
  customer: 'Kund',
}
