import { LOCALE } from '@/config'

const dateFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium' })
const dateTimeFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeStyle: 'short' })

export const formatDate = (iso: string) => dateFormat.format(new Date(iso))
export const formatDateTime = (iso: string) => dateTimeFormat.format(new Date(iso))
