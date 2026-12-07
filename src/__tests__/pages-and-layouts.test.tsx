import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import * as doctorsApi from '../api/doctors'
import * as patientsApi from '../api/patients'
import { ProtectedLayout } from '../components/layout/ProtectedLayout'
import { ToastProvider } from '../components/ui/toast'
import { DoctorSchedulePage } from '../pages/doctor/MySchedule'
import { MyAppointmentsPage } from '../pages/patient/MyAppointments'
import { SpecializationDoctorsPage } from '../pages/SpecializationDoctors'
import { resolvePostAuthPath } from '../lib/navigation'
import { RequireRole } from '../routes/guards'
import { useAuthStore } from '../stores/auth'

function renderWithProviders(ui: React.ReactNode, initialEntries: string[] = ['/']) {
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

describe('Regression tests for fixed UI/routing bugs', () => {
  it('ProtectedLayout displays correct pageTitle and active nav item on /admin/doctors', () => {
    useAuthStore.setState({
      accessToken: 'token',
      refreshToken: 'refresh',
      user: { id: '1', email: 'admin@clinic.com', role: 'Admin' },
    })

    renderWithProviders(
      <Routes>
        <Route path="admin" element={<ProtectedLayout role="Admin" />}>
          <Route index element={<div>Dashboard</div>} />
          <Route path="doctors" element={<div>Doctors</div>} />
          <Route path="specializations" element={<div>Specs</div>} />
        </Route>
      </Routes>,
      ['/admin/doctors'],
    )

    expect(screen.getByRole('heading', { name: 'إدارة الأطباء' })).toBeInTheDocument()
    const dashboardLink = screen.getByRole('link', { name: 'لوحة التحكم' })
    const doctorsLink = screen.getByRole('link', { name: 'إدارة الأطباء' })
    expect(dashboardLink).not.toHaveAttribute('aria-current', 'page')
    expect(doctorsLink).toHaveAttribute('aria-current', 'page')
  })

  it('MyAppointmentsPage shows ErrorState with error message instead of infinite skeleton when /patients/me fails', async () => {
    vi.spyOn(patientsApi, 'getCurrentPatient').mockRejectedValue(new Error('فشل الاتصال بالخادم'))

    renderWithProviders(<MyAppointmentsPage />)

    await waitFor(() => {
      expect(screen.getByText('تعذّر تحميل البيانات')).toBeInTheDocument()
    })
    expect(screen.getByText('فشل الاتصال بالخادم')).toBeInTheDocument()
  })

  it('MySchedulePage shows ErrorState instead of infinite skeleton when /doctors/me fails', async () => {
    vi.spyOn(doctorsApi, 'getCurrentDoctor').mockRejectedValue(new Error('خطأ في الخادم'))

    renderWithProviders(<DoctorSchedulePage />)

    await waitFor(() => {
      expect(screen.getByText('تعذّر تحميل البيانات')).toBeInTheDocument()
    })
    expect(screen.getByText('خطأ في الخادم')).toBeInTheDocument()
  })

  it('SpecializationDoctorsPage shows error instead of infinite skeleton for non-numeric id', () => {
    renderWithProviders(
      <Routes>
        <Route path="specializations/:specializationId" element={<SpecializationDoctorsPage />} />
      </Routes>,
      ['/specializations/abc'],
    )

    expect(screen.getByText('معرّف التخصص غير صالح')).toBeInTheDocument()
  })

  it('RequireRole logs out corrupted session with accessToken and null user instead of spinning forever', async () => {
    useAuthStore.setState({
      accessToken: 'corrupted-token',
      refreshToken: null,
      user: null,
    })

    renderWithProviders(
      <Routes>
        <Route path="patient" element={<RequireRole role="Patient" />}>
          <Route index element={<div>Secret</div>} />
        </Route>
        <Route path="login" element={<div>Login Page</div>} />
      </Routes>,
      ['/patient'],
    )

    await waitFor(() => {
      expect(screen.getByText('Login Page')).toBeInTheDocument()
    })
    expect(useAuthStore.getState().accessToken).toBeNull()
  })

  it('resolvePostAuthPath keeps /doctors/:id for Patient while blocking /doctor and /admin', () => {
    expect(resolvePostAuthPath('Patient', '/doctors/5')).toBe('/doctors/5')
    expect(resolvePostAuthPath('Patient', '/doctor')).toBe('/patient')
    expect(resolvePostAuthPath('Patient', '/admin/doctors')).toBe('/patient')
    expect(resolvePostAuthPath('Admin', '/admin/doctors')).toBe('/admin/doctors')
    expect(resolvePostAuthPath('Doctor', '/doctors/5')).toBe('/doctor')
  })
})
