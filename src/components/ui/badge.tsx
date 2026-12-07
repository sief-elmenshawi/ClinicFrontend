import type { HTMLAttributes } from 'react'
import { useLanguage } from '../../hooks/useLanguage'
import { cn } from '../../lib/utils'
import { AppointmentStatus, type AppointmentStatusValue } from '../../types'
import { getStatusLabel } from '../../lib/status'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'neutral' | 'success' | 'warning' | 'danger' | 'primary'
  dot?: boolean
}

const DOT_COLOR: Record<NonNullable<BadgeProps['variant']>, string> = {
  neutral: 'bg-ink-muted',
  success: 'bg-success-500',
  warning: 'bg-warning-500',
  danger: 'bg-danger-500',
  primary: 'bg-primary-500',
}

export function Badge({ className, variant = 'neutral', dot = false, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold',
        {
          'bg-surface-2 text-ink-soft ring-1 ring-inset ring-line': variant === 'neutral',
          'bg-success-50 text-success-700 ring-1 ring-inset ring-success-100 dark:bg-success-500/10 dark:text-success-300 dark:ring-success-500/20': variant === 'success',
          'bg-warning-50 text-warning-700 ring-1 ring-inset ring-warning-100 dark:bg-warning-500/10 dark:text-warning-400 dark:ring-warning-500/20': variant === 'warning',
          'bg-danger-50 text-danger-600 ring-1 ring-inset ring-danger-100 dark:bg-danger-500/10 dark:text-danger-400 dark:ring-danger-500/20': variant === 'danger',
          'bg-primary-50 text-primary-700 ring-1 ring-inset ring-primary-100 dark:bg-primary-500/10 dark:text-primary-300 dark:ring-primary-500/20': variant === 'primary',
        },
        className,
      )}
      {...props}
    >
      {dot && (
        <span className={cn('h-1.5 w-1.5 rounded-full', DOT_COLOR[variant], dot && 'animate-pulse-soft')} />
      )}
      {props.children}
    </span>
  )
}

export function StatusBadge({ status }: { status: AppointmentStatusValue }) {
  const { lang } = useLanguage()
  const variant: BadgeProps['variant'] =
    status === AppointmentStatus.Pending
      ? 'warning'
      : status === AppointmentStatus.Confirmed
        ? 'primary'
        : status === AppointmentStatus.Completed
          ? 'success'
          : 'danger'
  return (
    <Badge variant={variant} dot>
      {getStatusLabel(status, lang)}
    </Badge>
  )
}
