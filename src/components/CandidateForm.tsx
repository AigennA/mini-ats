import { useRef, useState, type FormEvent } from 'react'
import { t } from '@/i18n/sv'
import { validateCandidate, type CandidateInput, type CandidateValues } from '@/domain/candidates'
import type { Candidate, Job } from '@/lib/types'
import { Button, ErrorText, Field, controlClass } from './ui'

const f = t.candidates.fields
type Key = keyof CandidateInput

// Fältordningen styr vilket fel som får fokus först.
const FIELD_ORDER: Key[] = ['full_name', 'email', 'phone', 'linkedin_url', 'notes']

export default function CandidateForm({
  jobs,
  initial,
  showJobPicker = true,
  onSubmit,
}: {
  jobs: Job[]
  initial?: Candidate
  showJobPicker?: boolean
  onSubmit: (values: CandidateValues, jobId: string | null) => Promise<void>
}) {
  const [input, setInput] = useState<CandidateInput>({
    full_name: initial?.full_name ?? '',
    email: initial?.email ?? '',
    phone: initial?.phone ?? '',
    linkedin_url: initial?.linkedin_url ?? '',
    notes: initial?.notes ?? '',
  })
  const [jobId, setJobId] = useState('')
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
    if (!result.ok) {
      setErrors(result.errors)
      const firstInvalid = FIELD_ORDER.find((key) => result.errors[key])
      if (firstInvalid) refs.current[firstInvalid]?.focus()
      return
    }
    setErrors({})
    setSaving(true)
    try {
      await onSubmit(result.values, jobId || null)
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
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
      <ErrorText>{failed && t.candidates.saveFailed}</ErrorText>
      <Button type="submit" variant="primary" disabled={saving} className="w-full sm:w-auto">
        {saving ? t.app.saving : t.app.save}
      </Button>
    </form>
  )
}
