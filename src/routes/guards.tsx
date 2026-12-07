import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { FullPageSpinner } from '../components/ui/spinner'
import { useLanguage } from '../hooks/useLanguage'
import { useAuthStore } from '../stores/auth'
import type { Role } from '../types'

function protectedHome(role: Role | undefined): string {
  return role === 'Admin' ? '/admin' : role === 'Doctor' ? '/doctor' : '/patient'
}

export function RequireAuth() {
  const { tr } = useLanguage()
  const accessToken = useAuthStore((s) => s.accessToken)
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const location = useLocation()

  useEffect(() => {
    if (accessToken && !user) {
      logout()
    }
  }, [accessToken, user, logout])

  if (!accessToken) {
    return <Navigate to="/login" state={{ from: `${location.pathname}${location.search}` }} replace />
  }
  if (!user) {
    return <FullPageSpinner message={tr('جاري تحميل الجلسة...', 'Loading session...')} />
  }
  return <Outlet />
}

export function RequireRole({ role }: { role: Role }) {
  const { tr } = useLanguage()
  const user = useAuthStore((s) => s.user)
  const accessToken = useAuthStore((s) => s.accessToken)
  const logout = useAuthStore((s) => s.logout)
  const location = useLocation()

  useEffect(() => {
    if (accessToken && !user) {
      logout()
    }
  }, [accessToken, user, logout])

  if (!accessToken) {
    return <Navigate to="/login" state={{ from: `${location.pathname}${location.search}` }} replace />
  }
  if (!user) {
    return <FullPageSpinner message={tr('جاري تحميل الجلسة...', 'Loading session...')} />
  }
  if (user.role !== role) {
    return <Navigate to={protectedHome(user.role)} replace />
  }
  return <Outlet />
}

export function RedirectIfAuthed() {
  const accessToken = useAuthStore((s) => s.accessToken)
  const user = useAuthStore((s) => s.user)
  if (accessToken && user) {
    return <Navigate to={protectedHome(user.role)} replace />
  }
  return <Outlet />
}
