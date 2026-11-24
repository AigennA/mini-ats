import { t } from '@/i18n/sv'
import { stageLabel } from './stages'
import type { Activity } from '@/lib/types'

type Describable = Pick<Activity, 'type' | 'job_id' | 'from_stage' | 'to_stage'>

export function describeActivity(activity: Describable, jobTitles: ReadonlyMap<string, string>): string {
  const job = (activity.job_id && jobTitles.get(activity.job_id)) || t.panel.unknownJob

  switch (activity.type) {
    case 'candidate_created':
      return t.activity.candidate_created
    case 'application_created':
      return t.activity.application_created(job)
    case 'stage_changed':
      return t.activity.stage_changed(
        job,
        activity.from_stage ? stageLabel(activity.from_stage) : '',
        activity.to_stage ? stageLabel(activity.to_stage) : '',
      )
  }
}
