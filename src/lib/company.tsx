import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useAuth } from './auth'
import { useRepositories } from '@/data/RepositoriesContext'
import { ACTING_AS_STORAGE_KEY } from '@/config'
import type { Company } from './types'

// Vilket företag sidorna jobbar mot just nu. En kund har alltid sitt eget.
// En admin kan välja att "agera som" ett företag; valet sparas per flik.

/** ready: företag valt · loading: hämtas · missing: kundens företag gick inte att hämta · none: admin utan val */
export type CompanyStatus = 'ready' | 'loading' | 'missing' | 'none'

export type CompanyState = {
  company: Company | null
  status: CompanyStatus
  isActingAs: boolean
  actAs: (company: Company) => void
  stopActing: () => void
}

// Exporteras för tester, som sätter ett företag direkt utan inloggning.
export const CompanyContext = createContext<CompanyState | null>(null)

function readStored(): Company | null {
  try {
    const raw = sessionStorage.getItem(ACTING_AS_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Company) : null
  } catch {
    return null
  }
}

export function CompanyProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  const { companies } = useRepositories()
  const [actingAs, setActingAs] = useState<Company | null>(readStored)
  // Sparas med id:t det hämtades för, så att laddning kan härledas.
  const [fetched, setFetched] = useState<{ id: string; company: Company | null } | null>(null)

  const isAdmin = profile?.role === 'admin'
  const ownCompanyId = profile?.role === 'customer' ? profile.company_id : null

  useEffect(() => {
    if (!ownCompanyId) return
    let active = true
    companies.get(ownCompanyId).then(
      (company) => active && setFetched({ id: ownCompanyId, company }),
      () => active && setFetched({ id: ownCompanyId, company: null }),
    )
    return () => {
      active = false
    }
  }, [companies, ownCompanyId])

  const actAs = (company: Company) => {
    sessionStorage.setItem(ACTING_AS_STORAGE_KEY, JSON.stringify(company))
    setActingAs(company)
  }

  const stopActing = () => {
    sessionStorage.removeItem(ACTING_AS_STORAGE_KEY)
    setActingAs(null)
  }

  let company: Company | null = null
  let status: CompanyStatus = 'none'
  if (isAdmin) {
    company = actingAs
    status = actingAs ? 'ready' : 'none'
  } else if (ownCompanyId) {
    const loaded = fetched?.id === ownCompanyId
    company = loaded ? fetched.company : null
    status = !loaded ? 'loading' : company ? 'ready' : 'missing'
  }

  return (
    <CompanyContext.Provider value={{ company, status, isActingAs: isAdmin && actingAs !== null, actAs, stopActing }}>
      {children}
    </CompanyContext.Provider>
  )
}

export function useCompany() {
  const ctx = useContext(CompanyContext)
  if (!ctx) throw new Error('useCompany måste användas inom CompanyProvider')
  return ctx
}

/** För sidor bakom RequireCompany, där ett företag alltid är valt. */
export function useCurrentCompany(): Company {
  const { company } = useCompany()
  if (!company) throw new Error('useCurrentCompany kräver ett valt företag (RequireCompany)')
  return company
}
