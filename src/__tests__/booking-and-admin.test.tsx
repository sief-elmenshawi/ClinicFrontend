import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import * as appointmentsApi from '../api/appointments'
import * as doctorsApi from '../api/doctors'
import * as patientsApi from '../api/patients'
import * as specializationsApi from '../api/specializations'
import { ToastProvider } from '../components/ui/toast'
import { DoctorProfilePage } from '../pages/DoctorProfile'
import { NotFoundPage } from '../pages/NotFound'
import { ManageDoctorsPage } from '../pages/admin/ManageDoctors'
import { useAuthStore } from '../stores/auth'

function renderPage(ui: React.ReactNode, initialEntries: Array<string | { pathname: string; state?: unknown }> = ['/']) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, retryDelay: 0 } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={initialEntries}>
        <ToastProvider>{ui}</ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function LoginProbe() {
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? ''
  return <div>Login Redirected From: {from}</div>
}

describe('Booking, Admin validation, and 404 flows', () => {
  it('DoctorProfilePage links breadcrumb to specialization and redirects guest on slot click with state.from', async () => {
    vi.spyOn(doctorsApi, 'getAvailableSlots').mockResolvedValue([
      { startTime: '2026-12-08T10:00:00', endTime: '2026-12-08T10:30:00' },
    ])
    vi.spyOn(doctorsApi, 'getDoctorRatings').mockResolvedValue({
      averageScore: 0,
      totalRatings: 0,
      ratings: [],
    })

    renderPage(
      <Routes>
        <Route path="doctors/:doctorId" element={<DoctorProfilePage />} />
        <Route path="login" element={<LoginProbe />} />
      </Routes>,
      [
        {
          pathname: '/doctors/5',
          state: {
            id: 5,
            fullName: 'سارة علي',
            specializationName: 'قلب',
            specializationId: 2,
            consultationFee: 300,
          },
        },
      ],
    )

    const specLink = await screen.findByRole('link', { name: 'قلب' })
    expect(specLink).toHaveAttribute('href', '/specializations/2')

    const slotBtn = await screen.findByRole('button', { name: /10:00/ })
    fireEvent.click(slotBtn)

    await waitFor(() => {
      expect(screen.getByText('Login Redirected From: /doctors/5')).toBeInTheDocument()
    })
  })

  it('DoctorProfilePage lets authenticated Patient book an available slot', async () => {
    useAuthStore.setState({
      accessToken: 'tok',
      refreshToken: 'ref',
      user: { id: '9', email: 'patient@clinic.com', role: 'Patient' },
    })

    vi.spyOn(doctorsApi, 'getAvailableSlots').mockResolvedValue([
      { startTime: '2026-12-08T10:00:00', endTime: '2026-12-08T10:30:00' },
    ])
    vi.spyOn(doctorsApi, 'getDoctorRatings').mockResolvedValue({
      averageScore: 0,
      totalRatings: 0,
      ratings: [],
    })
    vi.spyOn(patientsApi, 'getCurrentPatient').mockResolvedValue({ id: 12, fullName: 'أحمد' })
    const createSpy = vi.spyOn(appointmentsApi, 'createAppointment').mockResolvedValue(99)

    renderPage(
      <Routes>
        <Route path="doctors/:doctorId" element={<DoctorProfilePage />} />
      </Routes>,
      [
        {
          pathname: '/doctors/5',
          state: {
            id: 5,
            fullName: 'سارة علي',
            specializationName: 'قلب',
            specializationId: 2,
            consultationFee: 300,
          },
        },
      ],
    )

    fireEvent.click(await screen.findByRole('button', { name: /10:00/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'تأكيد الحجز' }))

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith({
        doctorId: 5,
        patientId: 12,
        appointmentDateTime: '2026-12-08T10:00:00',
      })
    })
    expect(await screen.findByText('تم حجز موعدك بنجاح برقم 99')).toBeInTheDocument()
  })

  it('ManageDoctorsPage rejects invalid working hours where startTime >= endTime', async () => {
    vi.spyOn(specializationsApi, 'getAllSpecializations').mockResolvedValue([
      { id: 1, name: 'عظام' },
    ])
    vi.spyOn(doctorsApi, 'getAllDoctors').mockResolvedValue({
      items: [{ id: 3, fullName: 'خالد حسن', specializationName: 'عظام', consultationFee: 250 }],
      pageNumber: 1,
      pageSize: 50,
      totalCount: 1,
      totalPages: 1,
      hasPreviousPage: false,
      hasNextPage: false,
    })
    const addHourSpy = vi.spyOn(doctorsApi, 'addWorkingHour')

    renderPage(<ManageDoctorsPage />)

    fireEvent.click(await screen.findByRole('button', { name: /ساعات العمل/ }))
    fireEvent.change(screen.getByLabelText('البداية'), { target: { value: '18:00' } })
    fireEvent.change(screen.getByLabelText('النهاية'), { target: { value: '09:00' } })
    fireEvent.click(screen.getByRole('button', { name: 'حفظ ساعات العمل' }))

    expect(addHourSpy).not.toHaveBeenCalled()
    expect(await screen.findByText('وقت النهاية يجب أن يكون بعد وقت البداية')).toBeInTheDocument()
  })

  it('NotFoundPage displays 404 state with link to home', () => {
    renderPage(<NotFoundPage />)
    expect(screen.getByText('الصفحة غير موجودة')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'الرئيسية' })).toBeInTheDocument()
  })
})
