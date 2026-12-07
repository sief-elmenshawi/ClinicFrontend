import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowUpLeft, ChevronLeft, ChevronRight, SlidersHorizontal, Stethoscope, Users } from 'lucide-react'
import { getDoctorsBySpecialization } from '../api/doctors'
import { getAllSpecializations } from '../api/specializations'
import { Avatar } from '../components/ui/avatar'
import { ErrorState } from '../components/ui/States'
import { SearchField } from '../components/ui/SearchField'
import { Skeleton } from '../components/ui/spinner'
import { useLanguage } from '../hooks/useLanguage'
import { usePageTitle } from '../hooks/usePageTitle'

type Sort = 'default' | 'fee-asc' | 'fee-desc' | 'name'

export function SpecializationDoctorsPage() {
  const { lang, tr } = useLanguage()
  const { specializationId } = useParams()
  const id = Number(specializationId)
  const validId = Number.isInteger(id) && id > 0
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>('default')

  const specQuery = useQuery({
    queryKey: ['specializations', 'all'],
    queryFn: getAllSpecializations,
    select: (items) => items.find((s) => s.id === id),
    enabled: validId,
  })

  const doctorsQuery = useQuery({
    queryKey: ['doctors', 'by-specialization', id],
    queryFn: () => getDoctorsBySpecialization(id),
    enabled: validId,
  })

  const doctors = useMemo(() => {
    const list = [...(doctorsQuery.data ?? [])]
    const term = query.trim()
    const filtered = term ? list.filter((d) => d.fullName.includes(term) || d.fullName.toLowerCase().includes(term.toLowerCase())) : list
    if (sort === 'fee-asc') return filtered.sort((a, b) => a.consultationFee - b.consultationFee)
    if (sort === 'fee-desc') return filtered.sort((a, b) => b.consultationFee - a.consultationFee)
    if (sort === 'name') return filtered.sort((a, b) => a.fullName.localeCompare(b.fullName, lang))
    return filtered
  }, [doctorsQuery.data, query, sort, lang])

  const name = specQuery.data?.name ?? tr('التخصص', 'Specialization')
  usePageTitle(validId ? name : tr('التخصص', 'Specialization'))

  if (!validId) {
    return <ErrorState error={null} fallback={tr('معرّف التخصص غير صالح', 'Invalid specialization ID')} />
  }

  return (
    <div className="space-y-7 animate-fade-in-up">
      <nav className="flex items-center gap-1.5 text-sm" aria-label={tr('مسار التنقل', 'Breadcrumb')}>
        <Link to="/" className="font-bold text-ink-muted transition-colors hover:text-primary-600">{tr('الرئيسية', 'Home')}</Link>
        <ChevronRight className="h-3.5 w-3.5 text-ink-muted rtl:rotate-180" />
        <span className="font-black text-ink">{name}</span>
      </nav>

      <section className="relative overflow-hidden rounded-[1.75rem] border border-primary-100 bg-gradient-to-l from-primary-50 via-surface to-surface p-6 dark:border-primary-500/20 dark:from-primary-500/10 sm:p-8">
        <span className="pointer-events-none absolute -top-16 -start-10 h-52 w-52 rounded-full bg-primary-200/30 blur-3xl dark:bg-primary-500/10" />
        <div className="relative flex flex-wrap items-center gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-lg shadow-primary-500/25">
            <Stethoscope className="h-8 w-8" />
          </span>
          <div className="flex-1">
            <p className="text-xs font-black tracking-wider text-primary-600 dark:text-primary-400 uppercase">{tr('الأطباء المتاحون', 'Available Doctors')}</p>
            <h1 className="mt-1 text-2xl font-black text-ink sm:text-3xl">{tr(`أطباء ${name}`, `${name} Doctors`)}</h1>
            <p className="mt-1 text-sm text-ink-muted">{tr('اختر الطبيب المناسب لك واستعرض مواعيده المتاحة.', 'Choose your doctor and browse available time slots.')}</p>
          </div>
          {doctorsQuery.data && (
            <span className="flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm font-black text-ink shadow-sm ring-1 ring-line">
              <Users className="h-4 w-4 text-primary-500" />
              {doctorsQuery.data.length} {tr('طبيب', 'doctors')}
            </span>
          )}
        </div>
      </section>

      {doctorsQuery.data && doctorsQuery.data.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchField value={query} onChange={setQuery} label={tr('ابحث عن طبيب', 'Search doctors')} placeholder={tr('ابحث باسم الطبيب...', 'Search by doctor name...')} className="w-full sm:max-w-sm" />
          <label className="flex items-center gap-2 text-sm font-bold text-ink-soft">
            <SlidersHorizontal className="h-4 w-4 text-primary-500" />
            <span className="sr-only">{tr('ترتيب الأطباء', 'Sort doctors')}</span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as Sort)}
              className="h-11 rounded-xl border border-line bg-surface px-4 text-sm font-bold text-ink shadow-sm outline-none transition-colors focus:border-primary-400 focus:ring-4 focus:ring-primary-500/12"
            >
              <option value="default">{tr('الترتيب الافتراضي', 'Default order')}</option>
              <option value="fee-asc">{tr('الرسوم: الأقل أولًا', 'Fee: Low to High')}</option>
              <option value="fee-desc">{tr('الرسوم: الأعلى أولًا', 'Fee: High to Low')}</option>
              <option value="name">{tr('الاسم أبجديًا', 'Alphabetical')}</option>
            </select>
          </label>
        </div>
      )}

      {doctorsQuery.isPending ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex items-center gap-4 rounded-3xl border border-line-soft bg-surface p-5">
              <Skeleton className="h-14 w-14 rounded-full" />
              <div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3 w-1/3" /></div>
              <Skeleton className="h-8 w-16 rounded-xl" />
            </div>
          ))}
        </div>
      ) : doctorsQuery.error ? (
        <ErrorState error={doctorsQuery.error} onRetry={() => void doctorsQuery.refetch()} />
      ) : doctors.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line bg-surface/60 px-6 py-14 text-center">
          <Stethoscope className="mx-auto mb-3 h-9 w-9 text-ink-muted" />
          <p className="font-black text-ink">{query ? tr('لا يوجد طبيب بهذا الاسم', 'No doctor matches your search') : tr('لا يوجد أطباء في هذا التخصص حاليًا', 'No doctors in this specialization yet')}</p>
          <p className="mt-1 text-sm text-ink-muted">{query ? tr('جرّب اسمًا آخر.', 'Try a different name.') : tr('يُرجى المحاولة لاحقًا.', 'Please check back later.')}</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {doctors.map((doctor) => (
            <Link key={doctor.id} to={`/doctors/${doctor.id}`} state={{ ...doctor, specializationId: id }} className="group relative overflow-hidden rounded-3xl border border-line-soft bg-surface p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary-200 hover:shadow-xl hover:shadow-primary-500/10">
              <span className="pointer-events-none absolute -end-12 -top-12 h-32 w-32 rounded-full bg-primary-100/40 blur-2xl transition-all group-hover:bg-primary-200/60 dark:bg-primary-500/10" />
              <div className="relative flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3.5">
                  <Avatar name={doctor.fullName} size="lg" />
                  <div className="min-w-0">
                    <p className="truncate text-base font-black text-ink transition-colors group-hover:text-primary-700 dark:group-hover:text-primary-300">{tr(`د. ${doctor.fullName}`, `Dr. ${doctor.fullName}`)}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs font-bold text-ink-muted">
                      <Stethoscope className="h-3.5 w-3.5 text-primary-500" />
                      {doctor.specializationName}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <span className="rounded-xl bg-success-50 px-3 py-1.5 text-sm font-black text-success-700 ring-1 ring-inset ring-success-100 dark:bg-success-500/10 dark:text-success-300 dark:ring-success-500/20">
                    {doctor.consultationFee} {tr('ج', 'EGP')}
                  </span>
                  <span className="flex items-center gap-1 text-[11px] font-black text-primary-600 opacity-0 transition-opacity group-hover:opacity-100 dark:text-primary-400">
                    {tr('عرض المواعيد', 'View slots')} <ArrowUpLeft className="h-3 w-3 ltr:-scale-x-100" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <Link to="/" className="inline-flex items-center gap-1 text-sm font-bold text-ink-muted transition-colors hover:text-primary-600">
        <ChevronLeft className="h-4 w-4 ltr:-scale-x-100" />
        {tr('العودة لكل التخصصات', 'Back to all specializations')}
      </Link>
    </div>
  )
}
