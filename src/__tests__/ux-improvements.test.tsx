import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import * as authApi from '../api/auth'
import * as doctorsApi from '../api/doctors'
import * as specializationsApi from '../api/specializations'
import { OfflineBanner } from '../components/ui/OfflineBanner'
import { ToastProvider } from '../components/ui/toast'
import { LoginPage } from '../pages/Login'
import { RegisterPage } from '../pages/Register'
import { ManageDoctorsPage } from '../pages/admin/ManageDoctors'
import { useLanguageStore } from '../stores/language'

function renderWithRouter(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, retryDelay: 0 } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ToastProvider>{ui}</ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('UX and search improvements', () => {
  it('OfflineBanner appears on offline event and disappears when online', () => {
    renderWithRouter(<OfflineBanner />)

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    fireEvent(window, new Event('offline'))
    expect(screen.getByRole('alert')).toHaveTextContent('أنت غير متصل بالإنترنت حاليًا')

    fireEvent(window, new Event('online'))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('LoginPage sets dynamic document.title in Arabic and English', () => {
    renderWithRouter(<LoginPage />)
    expect(document.title).toBe('تسجيل الدخول | عيادة')

    fireEvent.click(screen.getByRole('button', { name: 'Switch to English' }))
    expect(document.title).toBe('Sign In | Clinic')

    useLanguageStore.getState().setLanguage('ar')
  })

  it('RegisterPage toggles confirmPassword visibility and clears API error when typing', async () => {
    vi.spyOn(authApi, 'register').mockRejectedValueOnce(new Error('البريد مستخدم'))

    renderWithRouter(<RegisterPage />)

    const confirmInput = screen.getByLabelText('تأكيد كلمة المرور') as HTMLInputElement
    expect(confirmInput.type).toBe('password')

    fireEvent.click(screen.getByRole('button', { name: 'إظهار تأكيد كلمة المرور' }))
    expect(confirmInput.type).toBe('text')

    fireEvent.change(screen.getByLabelText('الاسم الكامل'), { target: { value: 'أحمد علي' } })
    fireEvent.change(screen.getByLabelText('البريد الإلكتروني'), { target: { value: 'a@test.com' } })
    fireEvent.change(screen.getByLabelText('تاريخ الميلاد'), { target: { value: '1995-05-05' } })
    fireEvent.change(screen.getByLabelText('كلمة المرور'), { target: { value: '123456' } })
    fireEvent.change(confirmInput, { target: { value: '123456' } })

    fireEvent.click(screen.getByRole('button', { name: 'إنشاء الحساب' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('البريد مستخدم')

    fireEvent.change(screen.getByLabelText('البريد الإلكتروني'), { target: { value: 'b@test.com' } })
    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  it('ManageDoctorsPage searches across all pages when totalPages > 1', async () => {
    vi.spyOn(specializationsApi, 'getAllSpecializations').mockResolvedValue([
      { id: 1, name: 'عظام' },
    ])
    vi.spyOn(doctorsApi, 'getAllDoctors').mockResolvedValue({
      items: [{ id: 1, fullName: 'طبيب أول', specializationName: 'عظام', consultationFee: 200 }],
      pageNumber: 1,
      pageSize: 50,
      totalCount: 2,
      totalPages: 2,
      hasPreviousPage: false,
      hasNextPage: true,
    })
    const unpagedSpy = vi.spyOn(doctorsApi, 'getAllDoctorsUnpaged').mockResolvedValue([
      { id: 1, fullName: 'طبيب أول', specializationName: 'عظام', consultationFee: 200 },
      { id: 2, fullName: 'منى سعيد', specializationName: 'عظام', consultationFee: 300 },
    ])

    renderWithRouter(<ManageDoctorsPage />)

    expect(await screen.findByText('د. طبيب أول')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('ابحث عن طبيب'), { target: { value: 'منى' } })

    await waitFor(() => {
      expect(unpagedSpy).toHaveBeenCalledTimes(1)
    })
    expect(await screen.findByText('د. منى سعيد')).toBeInTheDocument()
    expect(screen.queryByText('د. طبيب أول')).not.toBeInTheDocument()
  })
})
