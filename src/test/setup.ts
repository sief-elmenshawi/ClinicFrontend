import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { useLanguageStore } from '../stores/language'

afterEach(() => {
  cleanup()
  localStorage.clear()
  useLanguageStore.getState().setLanguage('ar')
})
