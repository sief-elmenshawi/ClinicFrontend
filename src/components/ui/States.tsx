import type { LucideIcon } from 'lucide-react'
import { RefreshCw, SearchX, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { getApiError } from '../../api/client'
import { useLanguage } from '../../hooks/useLanguage'
import { Button } from './button'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
  compact?: boolean
}

export function EmptyState({ icon: Icon, title, description, action, compact }: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-surface/60 text-center ${compact ? 'px-5 py-8' : 'px-6 py-14'}`}>
      <span className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-100 to-primary-50 text-primary-600 dark:from-primary-500/20 dark:to-primary-500/5 dark:text-primary-300">
        <Icon className="h-7 w-7" />
        <span className="absolute -end-1 -top-1 h-3 w-3 rounded-full bg-primary-400/60 animate-pulse-soft" />
      </span>
      <p className="font-black text-ink">{title}</p>
      {description && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

interface ErrorStateProps {
  error: unknown
  onRetry?: () => void
  fallback?: string
  compact?: boolean
}

export function ErrorState({ error, onRetry, fallback, compact }: ErrorStateProps) {
  const { tr } = useLanguage()

  return (
    <div className={`flex flex-col items-center justify-center rounded-3xl border border-danger-100 bg-danger-50/60 text-center dark:border-danger-500/20 dark:bg-danger-500/5 ${compact ? 'px-5 py-8' : 'px-6 py-14'}`}>
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface text-danger-500 shadow-sm">
        <TriangleAlert className="h-6 w-6" />
      </span>
      <p className="font-black text-ink">{tr('تعذّر تحميل البيانات', 'Failed to load data')}</p>
      <p className="mt-1.5 max-w-md text-sm text-ink-soft">{getApiError(error, fallback)}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-5" onClick={onRetry} icon={<RefreshCw className="h-4 w-4" />}>
          {tr('إعادة المحاولة', 'Retry')}
        </Button>
      )}
    </div>
  )
}

export function NoResults({ query }: { query?: string }) {
  const { tr } = useLanguage()

  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center">
      <SearchX className="h-8 w-8 text-ink-muted" />
      <p className="text-sm font-bold text-ink">{tr('لا توجد نتائج مطابقة', 'No matching results')}</p>
      {query && (
        <p className="text-xs text-ink-muted">
          {tr(`جرّب كلمة بحث أخرى بدل «${query}»`, `Try another keyword instead of "${query}"`)}
        </p>
      )}
    </div>
  )
}
