import { useEffect } from 'react'
import { useLanguage } from './useLanguage'

const BASE_TITLES = {
  ar: 'عيادة | نظام حجز مواعيد الأطباء',
  en: 'Clinic | Doctor Appointment System',
} as const

export function usePageTitle(title?: string) {
  const { lang } = useLanguage()

  useEffect(() => {
    const appName = lang === 'ar' ? 'عيادة' : 'Clinic'
    document.title = title ? `${title} | ${appName}` : BASE_TITLES[lang]
    return () => {
      document.title = BASE_TITLES[lang]
    }
  }, [title, lang])
}
