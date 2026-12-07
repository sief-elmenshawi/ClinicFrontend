import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  HeartPulse,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react'
import { useAuthStore } from '../../stores/auth'
import { cn } from '../../lib/utils'
import { Avatar } from '../ui/avatar'
import { Button } from '../ui/button'
import { ThemeToggle } from '../ui/ThemeToggle'

function homePathFor(role: string | undefined) {
  return role === 'Admin' ? '/admin' : role === 'Doctor' ? '/doctor' : '/patient'
}

export function PublicLayout() {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const location = useLocation()
  const [openPath, setOpenPath] = useState<string | null>(null)
  const open = openPath === location.pathname
  const closeMenu = () => setOpenPath(null)

  const homePath = homePathFor(user?.role)

  const navClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'relative rounded-full px-4 py-2 text-sm font-bold transition-all duration-200',
      isActive
        ? 'bg-primary-50 text-primary-700 shadow-sm shadow-primary-100 dark:bg-primary-500/15 dark:text-primary-300'
        : 'text-ink-soft hover:bg-surface-2 hover:text-ink',
    )

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 glass border-b border-line/70">
        <div className="mx-auto flex h-[70px] w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="group flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-400 via-primary-600 to-primary-800 text-white shadow-lg shadow-primary-500/30 transition-transform duration-300 group-hover:rotate-6 group-hover:scale-105">
              <HeartPulse className="h-5 w-5" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-xl font-black text-gradient">عيادة</span>
              <span className="mt-1 text-[9px] font-black tracking-[0.2em] text-ink-muted uppercase">Clinic</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1.5 md:flex">
            <NavLink to="/" className={navClass} end>الرئيسية</NavLink>
            <Link to="/#specializations" className="rounded-full px-4 py-2 text-sm font-bold text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink">
              التخصصات
            </Link>
            <Link to="/#how-it-works" className="rounded-full px-4 py-2 text-sm font-bold text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink">
              كيف تعمل؟
            </Link>
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle />
            {!user ? (
              <>
                <Button variant="ghost" size="sm" onClick={() => navigate('/login')} icon={<LogIn className="h-4 w-4" />}>
                  تسجيل الدخول
                </Button>
                <Button size="sm" onClick={() => navigate('/register')} icon={<UserPlus className="h-4 w-4" />}>
                  ابدأ الآن
                </Button>
              </>
            ) : (
              <>
                <span className="hidden items-center gap-2 rounded-full border border-line bg-surface py-1 pe-1 ps-3 lg:flex">
                  <Avatar name={user.email} size="sm" className="h-7 w-7 text-[10px]" />
                  <span className="max-w-32 truncate text-xs font-bold text-ink-soft">{user.email.split('@')[0]}</span>
                </span>
                <Button size="sm" onClick={() => navigate(homePath)} icon={<LayoutDashboard className="h-4 w-4" />}>
                  لوحتي
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="تسجيل الخروج"
                  onClick={() => { logout(); navigate('/') }}
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setOpenPath(open ? null : location.pathname)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink-soft transition-colors hover:text-primary-600"
              aria-label={open ? 'إغلاق القائمة' : 'فتح القائمة'}
              aria-expanded={open}
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="animate-fade-in-up border-t border-line bg-surface px-4 pb-5 pt-3 shadow-xl md:hidden">
            <nav className="space-y-1">
              <NavLink to="/" onClick={closeMenu} className={navClass} end>الرئيسية</NavLink>
              <Link to="/#specializations" onClick={closeMenu} className="block rounded-full px-4 py-2 text-sm font-bold text-ink-soft">التخصصات</Link>
              <Link to="/#how-it-works" onClick={closeMenu} className="block rounded-full px-4 py-2 text-sm font-bold text-ink-soft">كيف تعمل؟</Link>
            </nav>
            <div className="mt-4 grid gap-2">
              {!user ? (
                <>
                  <Button className="w-full" onClick={() => { navigate('/register'); closeMenu() }} icon={<UserPlus className="h-4 w-4" />}>
                    إنشاء حساب جديد
                  </Button>
                  <Button variant="outline" className="w-full" onClick={() => { navigate('/login'); closeMenu() }} icon={<LogIn className="h-4 w-4" />}>
                    تسجيل الدخول
                  </Button>
                </>
              ) : (
                <>
                  <Button className="w-full" onClick={() => { navigate(homePath); closeMenu() }} icon={<LayoutDashboard className="h-4 w-4" />}>
                    اذهب إلى لوحتي
                  </Button>
                  <Button variant="outline" className="w-full" onClick={() => { logout(); navigate('/'); closeMenu() }} icon={<LogOut className="h-4 w-4" />}>
                    تسجيل الخروج
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-8 pb-16 animate-fade-in sm:px-6 lg:px-8 lg:pt-10">
        <Outlet />
      </main>

      <footer className="border-t border-line bg-surface/70">
        <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-400 to-primary-700 text-white">
                <HeartPulse className="h-5 w-5" />
              </span>
              <span className="text-lg font-black text-gradient">عيادة</span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-muted">
              منصة عصرية لحجز مواعيد الأطباء بسهولة. اختر تخصصك، طبيبك، والموعد المناسب لك في دقائق.
            </p>
          </div>
          <div>
            <p className="mb-3 text-sm font-black text-ink">روابط سريعة</p>
            <div className="flex flex-col gap-2 text-sm font-medium text-ink-muted">
              <Link to="/" className="transition-colors hover:text-primary-600">الرئيسية</Link>
              <Link to="/#specializations" className="transition-colors hover:text-primary-600">التخصصات الطبية</Link>
              <Link to="/#how-it-works" className="transition-colors hover:text-primary-600">كيف تعمل المنصة؟</Link>
            </div>
          </div>
          <div>
            <p className="mb-3 text-sm font-black text-ink">مساحة العمل</p>
            <div className="flex flex-col gap-2 text-sm font-medium text-ink-muted">
              <Link to="/login" className="transition-colors hover:text-primary-600">دخول المرضى والأطباء</Link>
              <Link to="/register" className="transition-colors hover:text-primary-600">إنشاء حساب مريض</Link>
            </div>
          </div>
        </div>
        <div className="border-t border-line-soft px-4 py-5 text-center text-xs font-medium text-ink-muted">
          © {new Date().getFullYear()} عيادة — جميع الحقوق محفوظة
          <span className="mx-2 inline-flex items-center gap-1 text-primary-600">
            <Sparkles className="inline h-3 w-3" /> صُنعت لتجربة أفضل
          </span>
        </div>
      </footer>
    </div>
  )
}
