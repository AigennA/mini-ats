import { useRef, useState, type FormEvent } from 'react'
import { t } from '@/i18n/sv'
import { validateJob, type JobInput, type JobValues } from '@/domain/jobs'
import type { Job } from '@/lib/types'
import { Button, ErrorText, Field, controlClass } from './ui'

const f = t.jobs.fields

// Rent formulär: validerar och lämnar värdena till onSubmit. Vet inget om databasen.
export default function JobForm({
  initial,
  onSubmit,
}: {
  initial?: Job
  onSubmit: (values: JobValues) => Promise<void>
}) {
  const [input, setInput] = useState<JobInput>({
    title: initial?.title ?? '',
    location: initial?.location ?? '',
    description: initial?.description ?? '',
  })
  const [errors, setErrors] = useState<Partial<Record<keyof JobInput, string>>>({})
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const titleRef = useRef<HTMLInputElement>(null)

  const set = (key: keyof JobInput) => (e: { target: { value: string } }) =>
    setInput((prev) => ({ ...prev, [key]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setFailed(false)
    const result = validateJob(input)
    if (!result.ok) {
      setErrors(result.errors)
      titleRef.current?.focus()
      return
    }
    setErrors({})
    setSaving(true)
    try {
      await onSubmit(result.values)
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label={f.title} error={errors.title}>
        {(p) => (
          <input {...p} ref={titleRef} required value={input.title} onChange={set('title')} className={controlClass} />
        )}
      </Field>
      <Field label={f.location}>
        {(p) => (
          <input
            {...p}
            value={input.location}
            onChange={set('location')}
            placeholder={f.locationPlaceholder}
            className={controlClass}
          />
        )}
      </Field>
      <Field label={f.description} hint={f.descriptionHint}>
        {(p) => (
          <textarea {...p} rows={8} value={input.description} onChange={set('description')} className={controlClass} />
        )}
      </Field>
      <ErrorText>{failed && t.jobs.saveFailed}</ErrorText>
      <Button type="submit" variant="primary" disabled={saving} className="w-full sm:w-auto">
        {saving ? t.app.saving : t.app.save}
      </Button>
    </form>
  )
}
