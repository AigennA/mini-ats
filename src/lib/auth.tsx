import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { Profile } from './types'
import { clearLastActivity } from './idle'
import { readSignOutReason, writeSignOutReason, type SignOutReason } from './signOutReason'

export type AuthState = {
  session: Session | null
  profile: Profile | null
  loading: boolean
  /** Orsaken sparas så att inloggningssidan kan förklara en automatisk utloggning. */
  signOut: (reason?: SignOutReason) => Promise<void>
}

// Exporteras för tester, som sätter en profil direkt utan Supabase.
export const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  // Profilen sparas tillsammans med användar-id:t den hämtades för, så att laddning
  // och utloggning kan härledas i stället för att nollställas i en effekt.
  const [fetched, setFetched] = useState<{ userId: string; profile: Profile | null } | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      // Utloggning som ingen av oss bad om: refresh-token ogiltig, återkallad eller utgången.
      if (event === 'SIGNED_OUT' && readSignOutReason() === null) writeSignOutReason('expired')
      setSession(next)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id

  useEffect(() => {
    if (!userId) return
    let active = true
    supabase
      .from('profiles')
      .select('id, role, company_id, full_name, email')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => active && setFetched({ userId, profile: data }))
    return () => {
      active = false
    }
  }, [userId])

  const profileLoaded = !userId || fetched?.userId === userId
  const profile = userId && fetched?.userId === userId ? fetched.profile : null
  const loading = session === undefined || !profileLoaded

  const signOut = async (reason: SignOutReason = 'user') => {
    writeSignOutReason(reason)
    clearLastActivity()
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider value={{ session: session ?? null, profile: profile ?? null, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth måste användas inom AuthProvider')
  return ctx
}
