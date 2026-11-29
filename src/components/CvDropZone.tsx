import { useId, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { CV_MIME_TYPE } from '@/config'
import { t } from '@/i18n/sv'
import { useRepositories } from '@/data/RepositoriesContext'
import { draftFromExtraction, type CvDraft } from '@/data/cvDraft'
import { validateCvFile } from '@/domain/cv'
import { ErrorText } from './ui'

const c = t.cvDrop

// Yta för att skapa en kandidat från ett CV (spec 002): dra in en PDF eller välj den med knappen.
// AI fyller i ett utkast; formuläret öppnas och rekryteraren kontrollerar och sparar.
export default function CvDropZone({ onParsed }: { onParsed: (draft: CvDraft) => void }) {
  const repos = useRepositories()
  const inputId = useId()
  const hintId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const read = async (file: File | undefined) => {
    setDragging(false)
    setError(null)
    if (!file || busy) return
    const invalid = validateCvFile(file)
    if (invalid) {
      setError(invalid)
      return
    }
    setBusy(true)
    try {
      const extraction = await repos.cvs.parse(file)
      onParsed(draftFromExtraction(extraction, file))
    } catch (err) {
      setError((err instanceof Error && err.message) || c.failed)
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const onDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault()
    read(e.dataTransfer.files?.[0])
  }
  const onDragOver = (e: DragEvent<HTMLElement>) => {
    e.preventDefault()
    if (!dragging) setDragging(true)
  }

  return (
    <section
      aria-label={c.label}
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={() => setDragging(false)}
      className={`space-y-2 rounded-lg border-2 border-dashed px-3 py-2 transition-colors sm:px-4 sm:py-3 ${
        dragging ? 'border-primary bg-subtle' : 'border-control'
      }`}
    >
      <div className="flex items-center gap-3">
        <svg
          aria-hidden="true"
          width="22"
          height="22"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          className="shrink-0 text-primary"
        >
          <path d="M10 13V3M6 7l4-4 4 4M3 13v3h14v-3" />
        </svg>
        <p id={hintId} className="mr-auto text-sm text-fg">
          {busy ? (
            c.reading
          ) : (
            <>
              <span className="hidden sm:inline">{c.hint}</span>
              <span className="sm:hidden">{c.hintShort}</span>
            </>
          )}
        </p>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={CV_MIME_TYPE}
          disabled={busy}
          aria-describedby={hintId}
          onChange={(e: ChangeEvent<HTMLInputElement>) => read(e.target.files?.[0])}
          className="peer sr-only"
        />
        <label
          htmlFor={inputId}
          className="inline-flex min-h-10 cursor-pointer items-center rounded-md bg-primary px-3 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus peer-disabled:cursor-not-allowed peer-disabled:opacity-50"
        >
          {c.choose}
        </label>
      </div>
      <p role="status" className="sr-only">
        {busy ? c.reading : ''}
      </p>
      <ErrorText>{error}</ErrorText>
    </section>
  )
}
