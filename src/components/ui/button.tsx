import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '../../lib/utils'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'soft'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  icon?: React.ReactNode
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, icon, children, disabled, ...props }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-bold whitespace-nowrap transition-all duration-200',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500',
        'active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50',
        {
          'bg-gradient-to-l from-primary-500 to-primary-700 text-white shadow-lg shadow-primary-600/25 hover:shadow-xl hover:shadow-primary-600/35 hover:brightness-110':
            variant === 'primary',
          'bg-ink text-canvas shadow-sm hover:opacity-90': variant === 'secondary',
          'border border-line bg-surface text-ink-soft shadow-sm hover:border-primary-300 hover:text-primary-700 dark:hover:text-primary-300':
            variant === 'outline',
          'text-primary-700 hover:bg-primary-50 dark:text-primary-300 dark:hover:bg-primary-500/10':
            variant === 'ghost',
          'bg-gradient-to-l from-danger-500 to-danger-600 text-white shadow-lg shadow-danger-500/25 hover:brightness-110':
            variant === 'danger',
          'bg-primary-50 text-primary-700 hover:bg-primary-100 dark:bg-primary-500/10 dark:text-primary-300 dark:hover:bg-primary-500/20':
            variant === 'soft',
        },
        {
          'h-9 rounded-lg px-3.5 text-xs': size === 'sm',
          'h-11 px-5 text-sm': size === 'md',
          'h-12 px-7 text-[15px]': size === 'lg',
        },
        className,
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : icon ? (
        icon
      ) : null}
      {children}
    </button>
  ),
)
Button.displayName = 'Button'
