import { t } from '@/i18n/sv'
import { STAGES, type Stage } from '@/lib/types'

export { STAGES }
export const DEFAULT_STAGE: Stage = 'new'
export const stageLabel = (stage: Stage): string => t.stages[stage]
