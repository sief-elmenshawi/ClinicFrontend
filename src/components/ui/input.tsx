import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { AlertCircle } from 'lucide-react'
import { cn } from '../../lib/utils'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
  icon?: ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, icon, id, ...props }, ref) => {
    const generatedId = useId()
    const inputId = id ?? props.name ?? generatedId
    const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-[13px] font-bold text-ink-soft">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <span className="absolute inset-y-0 end-0 flex items-center pe-3.5 text-ink-muted">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={!!error}
            aria-describedby={describedBy}
            className={cn(
              'h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm font-medium text-ink shadow-sm transition-all duration-200',
              'placeholder:font-normal placeholder:text-ink-muted',
              'hover:border-primary-300',
              'focus:border-primary-400 focus:outline-none focus:ring-4 focus:ring-primary-500/12',
              error && 'border-danger-400 focus:border-danger-400 focus:ring-danger-500/12',
              icon && 'pe-11',
              className,
            )}
            {...props}
          />
        </div>
        {error && (
          <p id={`${inputId}-error`} className="flex items-center gap-1 text-xs font-bold text-danger-600 dark:text-danger-400">
            <AlertCircle className="h-3.5 w-3.5" />
            {error}
          </p>
        )}
        {!error && hint && (
          <p id={`${inputId}-hint`} className="text-xs text-ink-muted">{hint}</p>
        )}
      </div>
    )
  },
)
Input.displayName = 'Input'
