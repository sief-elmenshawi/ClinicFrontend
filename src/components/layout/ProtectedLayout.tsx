import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  ChevronLeft,
  ClipboardList,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  Stethoscope,
  Tags,
  X,
} from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { useAuthStore } from '../../stores/auth'
import { cn } from '../../lib/utils'
import type { Role } from '../../types'
import { Avatar } from '../ui/avatar'
import { LanguageToggle } from '../ui/LanguageToggle'
import { NotificationBell } from '../ui/NotificationBell'
import { ThemeToggle } from '../ui/ThemeToggle'

export function ProtectedLayout({ role }: { role: Role }) {
  const { tr } = useLanguage()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const location = useLocation()
  const [openPath, setOpenPath] = useState<string | null>(null)
  const open = openPath === location.pathname
  const closeMenu = () => setOpenPath(null)

  const navItems: Record<Role, { to: string; label: string; icon: typeof Tags }[]> = {
    Admin: [
      { to: '/admin', label: tr('لوحة التحكم', 'Dashboard'), icon: LayoutDashboard },
      { to: '/admin/doctors', label: tr('إدارة الأطباء', 'Manage Doctors'), icon: Stethoscope },
      { to: '/admin/specializations', label: tr('التخصصات', 'Specializations'), icon: Tags },
    ],
    Doctor: [{ to: '/doctor', label: tr('جدول الحجوزات', 'My Schedule'), icon: CalendarDays }],
    Patient: [{ to: '/patient', label: tr('حجوزاتي', 'My Appointments'), icon: ClipboardList }],
  }

  const titles: Record<Role, string> = {
    Admin: tr('لوحة التحكم', 'Admin Portal'),
    Doctor: tr('لوحة الطبيب', 'Doctor Portal'),
    Patient: tr('لوحة المريض', 'Patient Portal'),
  }

  const roleLabels: Record<Role, string> = {
    Admin: tr('مدير النظام', 'Administrator'),
    Doctor: tr('طبيب', 'Doctor'),
    Patient: tr('مريض', 'Patient'),
  }

  const items = navItems[role]
  const basePath = `/${role.toLowerCase()}`
  const pageTitle =
    items.find((item) => item.to !== basePath && location.pathname.startsWith(item.to))?.label ??
    titles[role]

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="flex min-h-screen bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[120] focus:rounded-xl focus:bg-primary-600 focus:px-4 focus:py-2 focus:text-sm focus:font-black focus:text-white focus:shadow-lg"
      >
        {tr('الانتقال إلى المحتوى', 'Skip to main content')}
      </a>
      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 start-0 z-40 flex w-[272px] shrink-0 flex-col border-e border-line bg-surface transition-transform duration-300 ease-out',
          'lg:static lg:z-auto lg:translate-x-0',
          open ? 'translate-x-0 shadow-2xl' : 'rtl:translate-x-full ltr:-translate-x-full',
        )}
      >
        <div className="relative flex h-[76px] items-center justify-between overflow-hidden border-b border-line-soft px-5">
          <span className="pointer-events-none absolute -top-10 -start-10 h-32 w-32 rounded-full bg-primary-200/30 blur-2xl dark:bg-primary-500/10" />
          <Link to="/" className="relative flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-400 via-primary-600 to-primary-800 text-white shadow-lg shadow-primary-500/25">
              <HeartPulse className="h-5 w-5" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-xl font-black text-gradient">{tr('عيادة', 'Clinic')}</span>
              <span className="mt-1 text-[9px] font-black tracking-[0.18em] text-ink-muted uppercase">Clinic</span>
            </span>
          </Link>
          <button
            type="button"
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-2 lg:hidden"
            onClick={closeMenu}
            aria-label={tr('إغلاق القائمة', 'Close menu')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto p-4">
          <p className="mb-2 px-3 text-[10px] font-black tracking-[0.14em] text-ink-muted uppercase">
            {tr('القائمة الرئيسية', 'Main Menu')}
          </p>
          {items.map((item) => {
            const active = item.to === basePath ? location.pathname === item.to : location.pathname.startsWith(item.to)
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === basePath}
                onClick={closeMenu}
                className={cn(
                  'group relative flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-bold transition-all duration-200',
                  active
                    ? 'bg-gradient-to-l from-primary-500 to-primary-700 text-white shadow-lg shadow-primary-600/20'
                    : 'text-ink-soft hover:bg-surface-2 hover:text-ink',
                )}
              >
                <item.icon className={cn('h-[18px] w-[18px]', active ? 'text-white' : 'text-primary-500')} />
                <span className="flex-1">{item.label}</span>
                {active && <ChevronLeft className="h-4 w-4 text-white/70 ltr:-scale-x-100" />}
              </NavLink>
            )
          })}

          <div className="mt-8 rounded-2xl border border-primary-100 bg-gradient-to-bl from-primary-50 to-surface-2 p-4 dark:border-primary-500/20 dark:from-primary-500/10">
            <p className="text-xs font-black text-ink">{tr('تجربة سلسة دائمًا', 'Seamless experience')}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
              {tr(
                'كل ما تحتاجه لإدارة مواعيد العيادة في مكان واحد ومن أي جهاز.',
                'Everything you need to manage clinic appointments in one place from any device.',
              )}
            </p>
          </div>
        </nav>

        <div className="space-y-2 border-t border-line-soft p-4">
          <div className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
            {user && <Avatar name={user.email} size="sm" />}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-black text-ink">{user?.email.split('@')[0] ?? tr('مستخدم', 'User')}</p>
              <p className="mt-0.5 text-[11px] font-medium text-ink-muted">{user ? roleLabels[user.role] : ''}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-bold text-danger-600 transition-colors hover:bg-danger-50 dark:text-danger-400 dark:hover:bg-danger-500/10"
          >
            <LogOut className="h-4 w-4" />
            {tr('تسجيل الخروج', 'Sign Out')}
          </button>
        </div>
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-30 animate-fade-in bg-slate-950/50 backdrop-blur-sm lg:hidden"
          onClick={closeMenu}
          aria-hidden="true"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-[76px] items-center gap-3 glass border-b border-line px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setOpenPath(open ? null : location.pathname)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink-soft transition-colors hover:text-primary-600 lg:hidden"
            aria-label={open ? tr('إغلاق القائمة', 'Close menu') : tr('فتح القائمة', 'Open menu')}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold text-ink-muted">{titles[role]}</p>
            <h2 className="truncate text-base font-black text-ink sm:text-lg">{pageTitle}</h2>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 sm:flex">
            <span className="h-2 w-2 rounded-full bg-success-500 animate-pulse-soft" />
            <span className="text-xs font-bold text-ink-soft">{tr('النظام يعمل', 'System Online')}</span>
          </div>
          {role === 'Doctor' && <NotificationBell />}
          <LanguageToggle />
          <ThemeToggle />
        </header>

        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 p-4 outline-none animate-fade-in sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
