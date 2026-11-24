import { useCallback, useEffect, useRef, useState } from 'react'

type State<T> = {
  /** Funktionen som datan hämtades med; när load byts räknas gammal data som inaktuell. */
  source: (() => Promise<T>) | null
  data: T | undefined
  error: unknown
}

// Laddar data från en (memoiserad) funktion och ger tillbaka data, fel, laddning och reload.
// Bara svaret på den senaste förfrågan används, så att snabba ändringar inte visar gammal data.
export function useAsync<T>(load: () => Promise<T>) {
  const [state, setState] = useState<State<T>>({ source: null, data: undefined, error: null })
  const latest = useRef(0)

  const reload = useCallback(async () => {
    const request = ++latest.current
    try {
      const data = await load()
      if (request === latest.current) setState({ source: load, data, error: null })
    } catch (error) {
      if (request === latest.current) {
        setState((s) => ({ source: load, data: s.source === load ? s.data : undefined, error }))
      }
    }
  }, [load])

  useEffect(() => {
    reload()
    return () => {
      latest.current++
    }
  }, [reload])

  const current = state.source === load
  return {
    data: current ? state.data : undefined,
    error: current ? state.error : null,
    loading: !current,
    reload,
  }
}
