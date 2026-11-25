import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import type { AuthChangeEvent, Session } from '@supabase/supabase-js'
import { AuthProvider, useAuth } from './auth'
import { readSignOutReason, writeSignOutReason } from './signOutReason'
import { readLastActivity, writeLastActivity } from './idle'

// Supabase ersätts så att vi kan skicka auth-händelser själva.
const listeners: ((event: AuthChangeEvent, session: Session | null) => void)[] = []
const signOut = vi.fn(async () => ({ error: null }))

vi.mock('./supabase', () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange: (cb: (event: AuthChangeEvent, session: Session | null) => void) => {
        listeners.push(cb)
        return { data: { subscription: { unsubscribe: () => {} } } }
      },
      signOut: () => signOut(),
    },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }) }),
  },
}))

const emit = (event: AuthChangeEvent) => act(() => listeners.forEach((cb) => cb(event, null)))

function SignOutButton({ reason }: { reason?: 'user' | 'idle' }) {
  const { signOut } = useAuth()
  return <button onClick={() => signOut(reason)}>ut</button>
}

const renderProvider = (reason?: 'user' | 'idle') =>
  render(
    <AuthProvider>
      <SignOutButton reason={reason} />
    </AuthProvider>,
  )

describe('AuthProvider', () => {
  beforeEach(() => {
    listeners.length = 0
    signOut.mockClear()
  })

  it('sparar orsaken och glömmer senaste aktivitet när man loggar ut', async () => {
    writeLastActivity(123)
    renderProvider('idle')
    await act(async () => screen.getByRole('button').click())
    expect(readSignOutReason()).toBe('idle')
    expect(readLastActivity()).toBeNull()
    expect(signOut).toHaveBeenCalled()
  })

  it('räknar en vanlig utloggning som användarens eget val', async () => {
    renderProvider()
    await act(async () => screen.getByRole('button').click())
    expect(readSignOutReason()).toBe('user')
  })

  it('markerar en utloggning som ingen bad om som en session som gått ut', () => {
    renderProvider()
    emit('SIGNED_OUT')
    expect(readSignOutReason()).toBe('expired')
  })

  it('skriver inte över en orsak som redan finns', () => {
    writeSignOutReason('idle')
    renderProvider()
    emit('SIGNED_OUT')
    expect(readSignOutReason()).toBe('idle')
  })
})
