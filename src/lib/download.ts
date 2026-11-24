/** Hur länge blob-adressen lever efter klicket, så att alla webbläsare hinner starta nedladdningen. */
const REVOKE_DELAY_MS = 1000

// Laddar ner data som en JSON-fil i webbläsaren. Inget skickas till någon server.
// Länken läggs i dokumentet och adressen släpps först efter en stund: Firefox och Safari
// avbryter annars nedladdningen.
export function downloadJson(fileName: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.hidden = true
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS)
}
