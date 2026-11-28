import { format } from 'date-fns'
import { ar } from 'date-fns/locale'

type DateInput = Date | string | number

export const formatTime = (date: DateInput) => format(new Date(date), 'HH:mm')
export const formatShortDate = (date: DateInput) => format(new Date(date), 'd/M/yyyy')
export const formatArabicDate = (date: DateInput) => format(new Date(date), 'EEEE d/M/yyyy', { locale: ar })
export const formatDateWithTime = (date: DateInput) =>
  format(new Date(date), 'EEEE d/M/yyyy — HH:mm', { locale: ar })
