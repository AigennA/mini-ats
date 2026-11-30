import { useRef, useState, type ChangeEvent } from 'react'
import { CV_MIME_TYPE } from '@/config'
import { t } from '@/i18n/sv'
import { useRepositories } from '@/data/RepositoriesContext'
import { attachCv } from '@/data/attachCv'
import { cvDisplayName, validateCvFile } from '@/domain/cv'
import { Button, ErrorText, Field, FileInput, StatusMessage } from './ui'

type Props = {
  companyId: string
  candidateId: string
  cvPath: string | null
  onChanged: () => Promise<void> | void
}

// CV:t i kandidatpanelen: ladda upp, öppna, byta och ta bort. Den gamla filen tas bort först
// när den nya är sparad, så att ett misslyckat byte aldrig lämnar kandidaten utan CV.
export default function CvSection({ companyId, candidateId, cvPath, onChanged }: Props) {
  const repos = useRepositories()
  const inputRef = useRef<HTMLInputElement>(null)
  const [fieldError, setFieldError] = useState<string | undefined>()
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)

  const reset = () => {
    setError(null)
    setStatus('')
  }

  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    reset()
    const file = e.target.files?.[0]
    if (!file) return
    const invalid = validateCvFile(file)
    setFieldError(invalid ?? undefined)
    if (invalid) return

    setBusy(true)
    try {
      await attachCv(repos, companyId, candidateId, file)
      if (cvPath) await repos.cvs.remove(cvPath).catch((err) => console.error('Gammalt CV kunde inte tas bort', err))
      setStatus(t.cv.uploaded)
      await onChanged()
    } catch {
      setError(t.cv.errors.uploadFailed)
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const open = async () => {
    if (!cvPath) return
    reset()
    try {
      window.open(await repos.cvs.openUrl(cvPath), '_blank', 'noopener')
    } catch {
      setError(t.cv.errors.openFailed)
    }
  }

  const remove = async () => {
    if (!cvPath) return
    reset()
    try {
      await repos.cvs.remove(cvPath)
      await repos.candidates.setCvPath(candidateId, null)
      setConfirmRemove(false)
      setStatus(t.cv.removed)
      await onChanged()
    } catch {
      setError(t.cv.errors.removeFailed)
    }
  }

  return (
    <section aria-labelledby="panel-cv" className="space-y-3">
      <h3 id="panel-cv" className="font-medium">
        {t.cv.heading}
      </h3>
      <StatusMessage>{status}</StatusMessage>
      <ErrorText>{error}</ErrorText>

      {cvPath ? (
        // Ett tydligt filkort: ikon, filnamn och ett märke med text (inte bara färg) som säger att CV:t finns.
        <div
          role="group"
          aria-label={t.cv.currentLabel(cvDisplayName(cvPath))}
          className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface p-3 text-sm shadow-sm"
        >
          <span className="flex min-w-0 flex-1 items-center gap-3">
            <svg
              aria-hidden="true"
              width="28"
              height="32"
              viewBox="0 0 28 32"
              className="shrink-0 text-danger"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="M4 2h13l7 7v21H4z" className="fill-danger-soft" />
              <path d="M17 2v7h7" />
              <text x="14" y="25" textAnchor="middle" fontSize="7" fontWeight="700" fill="currentColor" stroke="none">
                PDF
              </text>
            </svg>
            <span className="min-w-0">
              <span className="block font-semibold break-all text-fg">{cvDisplayName(cvPath)}</span>
              <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-xs font-semibold text-success">
                <svg
                  aria-hidden="true"
                  width="12"
                  height="12"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <path d="M4 10.5l4 4 8-9" />
                </svg>
                {t.cv.uploadedBadge}
              </span>
            </span>
          </span>
          <Button onClick={open}>{t.cv.open}</Button>
          {confirmRemove ? (
            <>
              <Button variant="danger" onClick={remove}>
                {t.app.confirmDelete}
              </Button>
              <Button onClick={() => setConfirmRemove(false)}>{t.app.cancel}</Button>
            </>
          ) : (
            <Button variant="danger" onClick={() => setConfirmRemove(true)}>
              {t.cv.remove}
            </Button>
          )}
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-control px-3 py-4 text-center text-sm text-fg-muted">
          {t.cv.none}
        </p>
      )}
      {confirmRemove && <p className="text-sm text-danger">{t.cv.confirmRemove}</p>}

      <Field label={t.cv.field} error={fieldError}>
        {(p) => (
          <FileInput
            {...p}
            inputRef={inputRef}
            accept={CV_MIME_TYPE}
            fileName={null}
            chooseLabel={cvPath ? t.cv.replace : t.files.choose}
            disabled={busy}
            onChange={upload}
          />
        )}
      </Field>
      {busy && <p className="text-sm text-fg-muted">{t.cv.uploading}</p>}
    </section>
  )
}
