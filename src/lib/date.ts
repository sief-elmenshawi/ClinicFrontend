import { format, isValid } from 'date-fns'
import { ar } from 'date-fns/locale'

type DateInput = Date | string | number

export function parseDateInput(date: DateInput | null | undefined): Date | null {
  if (date === null || date === undefined || date === '') return null
  const parsed = date instanceof Date ? date : new Date(date)
  return isValid(parsed) ? parsed : null
}

function formatSafe(date: DateInput | null | undefined, pattern: string, withLocale = false): string {
  const parsed = parseDateInput(date)
  if (!parsed) return '—'
  return withLocale ? format(parsed, pattern, { locale: ar }) : format(parsed, pattern)
}

export const formatTime = (date: DateInput) => formatSafe(date, 'HH:mm')
export const formatShortDate = (date: DateInput) => formatSafe(date, 'd/M/yyyy')
export const formatArabicDate = (date: DateInput) => formatSafe(date, 'EEEE d/M/yyyy', true)
export const formatDateWithTime = (date: DateInput) =>
  formatSafe(date, 'EEEE d/M/yyyy — HH:mm', true)
