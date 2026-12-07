import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Language = 'ar' | 'en'

const TITLES: Record<Language, string> = {
  ar: 'عيادة | نظام حجز مواعيد الأطباء',
  en: 'Clinic | Doctor Appointment System',
}

export function applyDocumentLanguage(lang: Language) {
  if (typeof document === 'undefined') return
  document.documentElement.lang = lang
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  document.title = TITLES[lang]
}

interface LanguageState {
  language: Language
  setLanguage: (lang: Language) => void
  toggleLanguage: () => void
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set, get) => ({
      language: 'ar',
      setLanguage: (language) => {
        applyDocumentLanguage(language)
        set({ language })
      },
      toggleLanguage: () => {
        const next: Language = get().language === 'ar' ? 'en' : 'ar'
        applyDocumentLanguage(next)
        set({ language: next })
      },
    }),
    {
      name: 'clinic.lang',
      onRehydrateStorage: () => (state) => {
        applyDocumentLanguage(state?.language ?? 'ar')
      },
    },
  ),
)

export const getLanguage = (): Language => useLanguageStore.getState().language

export const tr = (ar: string, en: string, lang: Language = getLanguage()): string =>
  lang === 'ar' ? ar : en
