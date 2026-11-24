import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from './supabase'
import { useAuth } from './auth'
import type { Company } from './types'

// Vilket företag sidorna jobbar mot just nu. En kund har alltid sitt eget.
// En admin kan välja att "agera som" ett företag; valet sparas per flik.

type CompanyState = {
  company: Company | null
  isActingAs: boolean
  actAs: (company: Company) => void
  stopActing: () => void
}

const STORAGE_KEY = 'mini-ats:acting-as'
const CompanyContext = createContext<CompanyState | null>(null)

function readStored(): Company | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Company) : null
  } catch {
    return null
  }
}

export function CompanyProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  const [actingAs, setActingAs] = useState<Company | null>(readStored)
  const [fetchedCompany, setFetchedCompany] = useState<Company | null>(null)

  const ownCompanyId = profile?.role === 'customer' ? profile.company_id : null
  const ownCompany = fetchedCompany?.id === ownCompanyId ? fetchedCompany : null

  useEffect(() => {
    if (!ownCompanyId) return
    supabase
      .from('companies')
      .select('id, name, created_at')
      .eq('id', ownCompanyId)
      .maybeSingle()
      .then(({ data }) => setFetchedCompany(data))
  }, [ownCompanyId])

  const isAdmin = profile?.role === 'admin'

  const actAs = (company: Company) => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(company))
    setActingAs(company)
  }

  const stopActing = () => {
    sessionStorage.removeItem(STORAGE_KEY)
    setActingAs(null)
  }

  const company = isAdmin ? actingAs : ownCompany

  return (
    <CompanyContext.Provider
      value={{ company, isActingAs: isAdmin && actingAs !== null, actAs, stopActing }}
    >
      {children}
    </CompanyContext.Provider>
  )
}

export function useCompany() {
  const ctx = useContext(CompanyContext)
  if (!ctx) throw new Error('useCompany måste användas inom CompanyProvider')
  return ctx
}
