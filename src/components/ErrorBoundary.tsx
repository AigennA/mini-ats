import { Component, type ErrorInfo, type ReactNode } from 'react'
import { t } from '@/i18n/sv'
import { Button, linkButtonClass } from './ui'

type State = { failed: boolean }

/**
 * Fångar fel vid rendering så att användaren får en förklaring och en väg vidare i
 * stället för en vit skärm. Felet skrivs bara till konsolen: inga uppgifter lämnar
 * webbläsaren, och felets text visas aldrig (den kan innehålla tekniska detaljer).
 * Länken är en vanlig <a>, så felsidan fungerar även utanför routern.
 */
export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Oväntat fel i gränssnittet', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-12 text-center">
        <h1 className="font-brand text-2xl font-bold tracking-tight">{t.crash.title}</h1>
        <p className="max-w-md text-sm text-fg-muted">{t.crash.body}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="primary" onClick={() => window.location.reload()}>
            {t.crash.reload}
          </Button>
          <a href="/" className={linkButtonClass()}>
            {t.crash.home}
          </a>
        </div>
      </div>
    )
  }
}
