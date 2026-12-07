import { Search, X } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { cn } from '../../lib/utils'

interface SearchFieldProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  label?: string
}

export function SearchField({ value, onChange, placeholder, className, label }: SearchFieldProps) {
  const { tr } = useLanguage()

  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute inset-y-0 start-4 my-auto h-4 w-4 text-ink-muted" />
      <input
        type="search"
        aria-label={label ?? tr('بحث', 'Search')}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? tr('ابحث...', 'Search...')}
        className="h-11 w-full rounded-xl border border-line bg-surface ps-11 pe-10 text-sm font-medium text-ink shadow-sm outline-none transition-all placeholder:font-normal placeholder:text-ink-muted hover:border-primary-300 focus:border-primary-400 focus:ring-4 focus:ring-primary-500/12 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={tr('مسح البحث', 'Clear search')}
          className="absolute inset-y-0 end-3 my-auto flex h-6 w-6 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}
