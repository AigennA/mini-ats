import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
  // Några tester körs i node-miljö (utan webbläsar-API:er).
  if (typeof sessionStorage !== 'undefined') sessionStorage.clear()
})
