import { Languages } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { cn } from '../../lib/utils'

export function LanguageToggle({ className }: { className?: string }) {
  const { lang, toggleLanguage } = useLanguage()

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label={lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
      title={lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
      className={cn(
        'flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 text-xs font-black text-ink-soft shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-300 hover:text-primary-600 dark:hover:text-primary-300',
        className,
      )}
    >
      <Languages className="h-4 w-4 shrink-0" />
      <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
    </button>
  )
}
