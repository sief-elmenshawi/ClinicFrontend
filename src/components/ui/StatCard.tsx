import type { LucideIcon } from 'lucide-react'
import { ArrowUpLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '../../lib/utils'

type Tone = 'primary' | 'emerald' | 'sky' | 'violet' | 'amber' | 'rose'

const TONES: Record<Tone, { icon: string; glow: string }> = {
  primary: { icon: 'from-primary-500 to-primary-700', glow: 'shadow-primary-500/25' },
  emerald: { icon: 'from-emerald-500 to-teal-600', glow: 'shadow-emerald-500/25' },
  sky: { icon: 'from-sky-500 to-indigo-600', glow: 'shadow-sky-500/25' },
  violet: { icon: 'from-violet-500 to-purple-600', glow: 'shadow-violet-500/25' },
  amber: { icon: 'from-amber-500 to-orange-600', glow: 'shadow-amber-500/25' },
  rose: { icon: 'from-rose-500 to-pink-600', glow: 'shadow-rose-500/25' },
}

interface StatCardProps {
  label: string
  value: string | number
  icon: LucideIcon
  hint?: string
  tone?: Tone
  to?: string
  className?: string
}

export function StatCard({ label, value, icon: Icon, hint, tone = 'primary', to, className }: StatCardProps) {
  const toneClasses = TONES[tone]
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className={cn('flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg', toneClasses.icon, toneClasses.glow)}>
          <Icon className="h-6 w-6" />
        </span>
        {to && (
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-2 text-ink-muted transition-all duration-300 rtl:group-hover:-translate-x-0.5 ltr:group-hover:translate-x-0.5 group-hover:bg-primary-50 group-hover:text-primary-600 dark:group-hover:bg-primary-500/10">
            <ArrowUpLeft className="h-4 w-4 ltr:-scale-x-100" />
          </span>
        )}
      </div>
      <div className="mt-5">
        <p className="text-3xl font-black text-ink">{value}</p>
        <p className="mt-0.5 text-sm font-bold text-ink-soft">{label}</p>
        {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
      </div>
    </>
  )

  const classes = cn(
    'group relative overflow-hidden rounded-3xl border border-line-soft bg-surface p-5 shadow-[0_10px_30px_-20px_rgba(15,23,42,0.35)] transition-all duration-300',
    to && 'hover:-translate-y-1 hover:border-primary-200 hover:shadow-xl hover:shadow-primary-500/10',
    className,
  )

  if (to) {
    return <Link to={to} className={classes}>{content}</Link>
  }
  return <div className={classes}>{content}</div>
}
