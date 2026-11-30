import { useRef, useState, type FormEvent } from 'react'
import { t } from '@/i18n/sv'
import { validateCandidate, type CandidateInput, type CandidateValues } from '@/domain/candidates'
import { validateCvFile } from '@/domain/cv'
import { CV_MIME_TYPE } from '@/config'
import type { Candidate, Job } from '@/lib/types'
import type { CvDraft } from '@/data/cvDraft'
import { Button, ErrorText, Field, FileInput, controlClass } from './ui'

const f = t.candidates.fields
type Key = keyof CandidateInput

// Fältordningen styr vilket fel som får fokus först.
const FIELD_ORDER: Key[] = ['full_name', 'email', 'phone', 'linkedin_url', 'notes']

export default function CandidateForm({
  jobs,
  initial,
  showJobPicker = true,
  showCv = !initial,
  prefill,
  onSubmit,
}: {
  jobs: Job[]
  initial?: Candidate
  showJobPicker?: boolean
  /** CV väljs bara när kandidaten skapas; en befintlig kandidat har CV-delen i panelen. */
  showCv?: boolean
  /** Utkast ifyllt av AI från ett CV (spec 002); visas med en uppmaning att kontrollera. */
  prefill?: CvDraft
  onSubmit: (values: CandidateValues, jobId: string | null, cv: File | null) => Promise<void>
}) {
  const [input, setInput] = useState<CandidateInput>(
    prefill?.values ?? {
      full_name: initial?.full_name ?? '',
      email: initial?.email ?? '',
      phone: initial?.phone ?? '',
      linkedin_url: initial?.linkedin_url ?? '',
      notes: initial?.notes ?? '',
    },
  )
  const [jobId, setJobId] = useState('')
  const [cv, setCv] = useState<File | null>(prefill?.cv ?? null)
  const [cvError, setCvError] = useState<string | undefined>()
  const cvRef = useRef<HTMLInputElement>(null)
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({})
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const refs = useRef<Partial<Record<Key, HTMLInputElement | HTMLTextAreaElement | null>>>({})

  const openJobs = jobs.filter((job) => job.status === 'open')

  const bind = (key: Key) => ({
    ref: (el: HTMLInputElement | HTMLTextAreaElement | null) => {
      refs.current[key] = el
    },
    value: input[key],
    onChange: (e: { target: { value: string } }) => setInput((prev) => ({ ...prev, [key]: e.target.value })),
    className: controlClass,
  })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setFailed(false)
    const result = validateCandidate(input)
    const cvInvalid = cv ? (validateCvFile(cv) ?? undefined) : undefined
    setCvError(cvInvalid)
    if (!result.ok) {
      setErrors(result.errors)
      const firstInvalid = FIELD_ORDER.find((key) => result.errors[key])
      if (firstInvalid) refs.current[firstInvalid]?.focus()
      return
    }
    setErrors({})
    if (cvInvalid) {
      cvRef.current?.focus()
      return
    }
    setSaving(true)
    try {
      await onSubmit(result.values, jobId || null, cv)
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {prefill && (
        <p className="rounded-md border border-l-4 border-line border-l-primary bg-subtle px-3 py-2 text-sm">
          {t.cvDrop.aiNote}
        </p>
      )}
      <Field label={f.fullName} error={errors.full_name}>
        {(p) => <input {...p} {...bind('full_name')} required autoComplete="off" />}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={f.email} error={errors.email}>
          {(p) => <input {...p} {...bind('email')} type="email" autoComplete="off" />}
        </Field>
        <Field label={f.phone} error={errors.phone}>
          {(p) => <input {...p} {...bind('phone')} type="tel" autoComplete="off" />}
        </Field>
      </div>
      <Field label={f.linkedin} error={errors.linkedin_url}>
        {(p) => (
          <input {...p} {...bind('linkedin_url')} type="url" inputMode="url" placeholder={f.linkedinPlaceholder} />
        )}
      </Field>
      <Field label={f.notes}>{(p) => <textarea {...p} {...bind('notes')} rows={4} />}</Field>
      {showJobPicker && (
        <Field label={f.job}>
          {(p) => (
            <select {...p} value={jobId} onChange={(e) => setJobId(e.target.value)} className={controlClass}>
              <option value="">{f.noJob}</option>
              {openJobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title}
                </option>
              ))}
            </select>
          )}
        </Field>
      )}
      {showCv && (
        <Field label={t.cv.field} error={cvError}>
          {(p) => (
            <FileInput
              {...p}
              inputRef={cvRef}
              accept={CV_MIME_TYPE}
              fileName={cv?.name ?? null}
              chooseLabel={cv ? t.cv.replace : t.files.choose}
              onChange={(e) => {
                setCv(e.target.files?.[0] ?? null)
                setCvError(undefined)
              }}
              removeLabel={t.cv.remove}
              onRemove={() => {
                setCv(null)
                setCvError(undefined)
                // Annars väljer webbläsaren inte samma fil igen, och fokus tappas när knappen försvinner.
                if (cvRef.current) {
                  cvRef.current.value = ''
                  cvRef.current.focus()
                }
              }}
            />
          )}
        </Field>
      )}
      <ErrorText>{failed && t.candidates.saveFailed}</ErrorText>
      <Button type="submit" variant="primary" disabled={saving} className="w-full sm:w-auto">
        {saving ? t.app.saving : t.app.save}
      </Button>
    </form>
  )
}
