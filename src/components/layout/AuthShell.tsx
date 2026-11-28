import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck2, HeartPulse, LockKeyhole, Sparkles, Stethoscope } from 'lucide-react'
import { Card } from '../ui/card'
import { ThemeToggle } from '../ui/ThemeToggle'

interface AuthShellProps {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}

const HIGHLIGHTS = [
  { icon: CalendarCheck2, title: 'حجز في دقائق', text: 'اختر طبيبك وموعدك بخطوات بسيطة' },
  { icon: Stethoscope, title: 'أطباء متخصصون', text: 'مجموعة واسعة من التخصصات الطبية' },
  { icon: LockKeyhole, title: 'بياناتك محمية', text: 'جلسات آمنة وتحديث تلقائي للرموز' },
]

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)]">
      <div className="relative flex min-h-screen flex-col justify-center px-4 py-20 sm:px-8 lg:px-14">
        <div className="absolute top-6 right-5 flex items-center gap-2.5 sm:right-8 lg:right-14">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-400 to-primary-700 text-white shadow-lg shadow-primary-500/25">
              <HeartPulse className="h-5 w-5" />
            </span>
            <span className="text-lg font-black text-gradient">عيادة</span>
          </Link>
        </div>
        <div className="absolute top-6 left-5 sm:left-8 lg:left-14">
          <ThemeToggle />
        </div>

        <div className="mx-auto w-full max-w-md animate-fade-in-up">
          <div className="mb-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1.5 text-[11px] font-black text-primary-700 dark:bg-primary-500/10 dark:text-primary-300">
              <Sparkles className="h-3.5 w-3.5" />
              مرحبًا بك في عيادة
            </span>
            <h1 className="mt-4 text-3xl font-black text-ink sm:text-[34px]">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">{subtitle}</p>
          </div>

          <Card className="p-6 sm:p-7">{children}</Card>
          <div className="mt-6 text-center text-sm text-ink-muted">{footer}</div>
        </div>
      </div>

      <div className="mesh relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-20" />
        <span className="pointer-events-none absolute -top-24 -start-24 h-80 w-80 rounded-full bg-white/10 blur-3xl animate-float" />
        <span className="pointer-events-none absolute -bottom-28 -end-20 h-96 w-96 rounded-full bg-primary-300/20 blur-3xl animate-float-delayed" />

        <div className="relative flex items-center gap-2 self-end rounded-full bg-white/15 px-4 py-2 text-xs font-bold backdrop-blur">
          <Sparkles className="h-3.5 w-3.5" />
          تجربة رعاية عصرية
        </div>

        <div className="relative max-w-lg">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-3xl bg-white/15 backdrop-blur ring-1 ring-white/20">
            <HeartPulse className="h-8 w-8" />
          </div>
          <h2 className="text-3xl font-black leading-relaxed">
            صحتك أولويتنا،
            <br />
            وحجز موعدك بسيط أكثر من أي وقت.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/75">
            واجهة سريعة، واضحة، ومصممة لتكون تجربتك مع العيادة سهلة من أول نقرة حتى موعد الكشف.
          </p>

          <div className="mt-8 space-y-3">
            {HIGHLIGHTS.map((item) => (
              <div key={item.title} className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3.5 backdrop-blur ring-1 ring-white/10">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                  <item.icon className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="text-sm font-black">{item.title}</p>
                  <p className="mt-0.5 text-[11px] text-white/70">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs font-medium text-white/60">© {new Date().getFullYear()} عيادة — نظام حجز المواعيد</p>
      </div>
    </div>
  )
}
