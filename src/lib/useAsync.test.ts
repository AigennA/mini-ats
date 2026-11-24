import { describe, expect, it } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { useAsync } from './useAsync'

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((r) => (resolve = r))
  return { promise, resolve }
}

describe('useAsync', () => {
  it('laddar data', async () => {
    const load = async () => 'data'
    const { result } = renderHook(() => useAsync(load))
    expect(result.current.loading).toBe(true)
    await waitFor(() => expect(result.current.data).toBe('data'))
    expect(result.current.loading).toBe(false)
  })

  it('behåller bara svaret från den senaste förfrågan', async () => {
    const calls = [deferred<string>(), deferred<string>(), deferred<string>()]
    let i = 0
    const load = () => calls[i++].promise
    const { result } = renderHook(() => useAsync(load))

    calls[0].resolve('först')
    await waitFor(() => expect(result.current.data).toBe('först'))

    let older!: Promise<void>
    let newer!: Promise<void>
    act(() => {
      older = result.current.reload()
      newer = result.current.reload()
    })
    calls[2].resolve('senast')
    await act(() => newer)
    calls[1].resolve('gammalt')
    await act(() => older)

    expect(result.current.data).toBe('senast')
  })

  it('visar laddning och glömmer gammal data när källan byts', async () => {
    const second = deferred<string>()
    const { result, rerender } = renderHook(({ load }) => useAsync(load), {
      initialProps: { load: async () => 'kund A' },
    })
    await waitFor(() => expect(result.current.data).toBe('kund A'))

    rerender({ load: () => second.promise })
    expect(result.current.loading).toBe(true)
    expect(result.current.data).toBeUndefined()

    second.resolve('kund B')
    await waitFor(() => expect(result.current.data).toBe('kund B'))
  })

  it('rapporterar fel', async () => {
    const load = async () => Promise.reject(new Error('nät'))
    const { result } = renderHook(() => useAsync(load))
    await waitFor(() => expect(result.current.error).toBeInstanceOf(Error))
    expect(result.current.loading).toBe(false)
  })
})
