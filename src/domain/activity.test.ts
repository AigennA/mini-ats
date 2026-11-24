import { describe, expect, it } from 'vitest'
import { describeActivity } from './activity'
import { t } from '@/i18n/sv'

const jobTitles = new Map([['job-1', 'Frontendutvecklare']])

describe('describeActivity', () => {
  it('beskriver en ny kandidat', () => {
    expect(describeActivity({ type: 'candidate_created', job_id: null, from_stage: null, to_stage: null }, jobTitles)).toBe(
      t.activity.candidate_created,
    )
  })

  it('beskriver att kandidaten lades till i ett jobb', () => {
    expect(
      describeActivity({ type: 'application_created', job_id: 'job-1', from_stage: null, to_stage: 'new' }, jobTitles),
    ).toBe('Lades till i Frontendutvecklare')
  })

  it('beskriver ett stegbyte med svenska stegnamn', () => {
    expect(
      describeActivity(
        { type: 'stage_changed', job_id: 'job-1', from_stage: 'new', to_stage: 'interview' },
        jobTitles,
      ),
    ).toBe('Frontendutvecklare: Ny → Intervju')
  })

  it('hanterar borttagna jobb', () => {
    expect(
      describeActivity({ type: 'application_created', job_id: null, from_stage: null, to_stage: 'new' }, jobTitles),
    ).toBe(`Lades till i ${t.panel.unknownJob}`)
  })
})
