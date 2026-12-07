import { getLanguage, type Language } from '../stores/language'
import { AppointmentStatus } from '../types'

export const STATUS_LABELS: Record<number, string> = {
  [AppointmentStatus.Pending]: 'معلق',
  [AppointmentStatus.Confirmed]: 'مؤكد',
  [AppointmentStatus.Completed]: 'مكتمل',
  [AppointmentStatus.Cancelled]: 'ملغي',
  [AppointmentStatus.NoShow]: 'لم يحضر',
}

export const STATUS_LABELS_BY_LANG: Record<Language, Record<number, string>> = {
  ar: STATUS_LABELS,
  en: {
    [AppointmentStatus.Pending]: 'Pending',
    [AppointmentStatus.Confirmed]: 'Confirmed',
    [AppointmentStatus.Completed]: 'Completed',
    [AppointmentStatus.Cancelled]: 'Cancelled',
    [AppointmentStatus.NoShow]: 'No Show',
  },
}

export function getStatusLabel(status: number, lang: Language = getLanguage()): string {
  return STATUS_LABELS_BY_LANG[lang][status] ?? (lang === 'ar' ? 'غير معروف' : 'Unknown')
}

export const STATUS_ACCENT: Record<number, string> = {
  [AppointmentStatus.Pending]: 'border-warning-400',
  [AppointmentStatus.Confirmed]: 'border-primary-400',
  [AppointmentStatus.Completed]: 'border-success-400',
  [AppointmentStatus.Cancelled]: 'border-neutral-300',
  [AppointmentStatus.NoShow]: 'border-danger-300',
}
