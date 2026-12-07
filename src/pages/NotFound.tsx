import { Compass, Home, LayoutDashboard } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/button'
import { useLanguage } from '../hooks/useLanguage'
import { usePageTitle } from '../hooks/usePageTitle'
import { useAuthStore } from '../stores/auth'

export function NotFoundPage() {
  const { tr } = useLanguage()
  usePageTitle('404')
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const dashboardPath = user?.role === 'Admin' ? '/admin' : user?.role === 'Doctor' ? '/doctor' : '/patient'

  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4">
      <div className="card-surface w-full max-w-md rounded-3xl p-8 text-center animate-fade-in-up">
        <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-300">
          <Compass className="h-8 w-8" />
        </span>
        <p className="text-xs font-black tracking-[0.2em] text-primary-600 uppercase dark:text-primary-400">404</p>
        <h1 className="mt-2 text-2xl font-black text-ink">{tr('الصفحة غير موجودة', 'Page not found')}</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          {tr('الرابط الذي تحاول الوصول إليه غير صحيح أو تم نقله.', 'The link you are trying to visit does not exist or has been moved.')}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button onClick={() => navigate('/')} icon={<Home className="h-4 w-4" />}>
            {tr('الرئيسية', 'Home')}
          </Button>
          {user && (
            <Button variant="outline" onClick={() => navigate(dashboardPath)} icon={<LayoutDashboard className="h-4 w-4" />}>
              {tr('لوحتي', 'Dashboard')}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
