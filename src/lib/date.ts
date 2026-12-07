import { format, isValid } from 'date-fns'
import { ar, enUS } from 'date-fns/locale'
import { getLanguage, type Language } from '../stores/language'

type DateInput = Date | string | number

export function parseDateInput(date: DateInput | null | undefined): Date | null {
  if (date === null || date === undefined || date === '') return null
  const parsed = date instanceof Date ? date : new Date(date)
  return isValid(parsed) ? parsed : null
}

function formatSafe(
  date: DateInput | null | undefined,
  pattern: string,
  lang?: Language,
): string {
  const parsed = parseDateInput(date)
  if (!parsed) return '—'
  if (!lang) return format(parsed, pattern)
  return format(parsed, pattern, { locale: lang === 'ar' ? ar : enUS })
}

export const formatTime = (date: DateInput) => formatSafe(date, 'HH:mm')
export const formatShortDate = (date: DateInput, lang: Language = getLanguage()) =>
  formatSafe(date, lang === 'ar' ? 'd/M/yyyy' : 'MMM d, yyyy', lang)
export const formatArabicDate = (date: DateInput, lang: Language = getLanguage()) =>
  formatSafe(date, lang === 'ar' ? 'EEEE d/M/yyyy' : 'EEEE, MMM d, yyyy', lang)
export const formatDateWithTime = (date: DateInput, lang: Language = getLanguage()) =>
  formatSafe(date, lang === 'ar' ? 'EEEE d/M/yyyy — HH:mm' : 'EEE, MMM d, yyyy — HH:mm', lang)
