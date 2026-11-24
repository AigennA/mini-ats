import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'

// När hela sviten körs parallellt (lokalt och i CI) kan en omladdning ta mer än
// standardsekunden; annars blir tester som väntar på nytt innehåll slumpvis röda.
const ASYNC_TIMEOUT_MS = 3000
configure({ asyncUtilTimeout: ASYNC_TIMEOUT_MS })

afterEach(() => {
  cleanup()
  // Några tester körs i node-miljö (utan webbläsar-API:er).
  if (typeof sessionStorage !== 'undefined') sessionStorage.clear()
  if (typeof localStorage !== 'undefined') localStorage.clear()
})
