import { format } from 'date-fns'
import { useLanguage } from '../../hooks/useLanguage'
import { cn } from '../../lib/utils'

const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
const EN_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

interface DateStripProps {
  days: Date[]
  selected: string
  onChange: (value: string) => void
}

export function DateStrip({ days, selected, onChange }: DateStripProps) {
  const { lang, tr } = useLanguage()
  const dayNames = lang === 'ar' ? AR_DAYS : EN_DAYS

  return (
    <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2" role="group" aria-label={tr('اختر اليوم', 'Select date')}>
      {days.map((day, index) => {
        const key = format(day, 'yyyy-MM-dd')
        const active = key === selected
        return (
          <button
            key={key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(key)}
            className={cn(
              'relative flex min-w-[76px] shrink-0 flex-col items-center gap-0.5 rounded-2xl border px-4 py-2.5 text-sm font-bold transition-all duration-200 active:scale-95',
              active
                ? 'border-transparent bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-lg shadow-primary-500/25'
                : 'border-line bg-surface text-ink-soft hover:border-primary-300 hover:bg-primary-50/50 dark:hover:bg-primary-500/10',
            )}
          >
            <span className={cn('text-xs', active ? 'text-primary-100' : 'text-ink-muted')}>
              {index === 0 ? tr('اليوم', 'Today') : dayNames[day.getDay()]}
            </span>
            <span className="text-base leading-tight">{format(day, lang === 'ar' ? 'd/M' : 'M/d')}</span>
            {index === 0 && (
              <span className={cn('absolute -top-1 -end-1 h-2.5 w-2.5 rounded-full ring-2 ring-surface', active ? 'bg-white' : 'bg-success-500')} />
            )}
          </button>
        )
      })}
    </div>
  )
}
