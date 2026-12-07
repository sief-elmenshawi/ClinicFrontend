import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PublicLayout } from '../components/layout/PublicLayout'
import { StatusBadge } from '../components/ui/badge'
import { ToastProvider } from '../components/ui/toast'
import { formatShortDate } from '../lib/date'
import { useLanguageStore } from '../stores/language'
import { AppointmentStatus } from '../types'

function renderPublic() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ToastProvider>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route
                index
                element={<StatusBadge status={AppointmentStatus.Pending} />}
              />
            </Route>
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Language toggle (Arabic default + English switch)', () => {
  it('defaults to Arabic (rtl) and toggles cleanly between Arabic and English', () => {
    renderPublic()

    expect(useLanguageStore.getState().language).toBe('ar')
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(screen.getByText('معلق')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'الرئيسية' }).length).toBeGreaterThan(0)
    expect(formatShortDate('2026-12-08T10:00:00')).toBe('8/12/2026')

    const toggleButtons = screen.getAllByRole('button', { name: 'Switch to English' })
    fireEvent.click(toggleButtons[0])

    expect(useLanguageStore.getState().language).toBe('en')
    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
    expect(screen.getByText('Pending')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Home' }).length).toBeGreaterThan(0)
    expect(formatShortDate('2026-12-08T10:00:00')).toBe('Dec 8, 2026')

    const backButtons = screen.getAllByRole('button', { name: 'التبديل إلى العربية' })
    fireEvent.click(backButtons[0])

    expect(useLanguageStore.getState().language).toBe('ar')
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(screen.getByText('معلق')).toBeInTheDocument()
  })
})
