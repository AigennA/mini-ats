import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { Role } from './types'

export type CreateUserInput = {
  email: string
  password: string
  full_name: string
  role: Role
  company_id?: string
  company_name?: string
}

// Edge Functions svarar med { error } i kroppen; plocka fram texten om den finns.
async function errorMessage(error: unknown): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    try {
      const body = await error.context.json()
      if (typeof body?.error === 'string') return body.error
    } catch {
      // ignorera, faller tillbaka nedan
    }
  }
  return 'Något gick fel. Försök igen.'
}

export async function createUser(input: CreateUserInput) {
  const { data, error } = await supabase.functions.invoke('create-user', { body: input })
  if (error) throw new Error(await errorMessage(error))
  return data as { id: string; email: string; role: Role; company_id: string | null }
}
