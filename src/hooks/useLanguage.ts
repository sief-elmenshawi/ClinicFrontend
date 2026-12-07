import { useCallback } from 'react'
import { useLanguageStore, type Language } from '../stores/language'

export function useLanguage() {
  const language = useLanguageStore((s) => s.language)
  const setLanguage = useLanguageStore((s) => s.setLanguage)
  const toggleLanguage = useLanguageStore((s) => s.toggleLanguage)

  const tr = useCallback(
    (ar: string, en: string) => (language === 'ar' ? ar : en),
    [language],
  )

  return {
    lang: language as Language,
    isRtl: language === 'ar',
    setLanguage,
    toggleLanguage,
    tr,
  }
}
