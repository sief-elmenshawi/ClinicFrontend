import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Plus, SearchX, Sparkles, Tags } from 'lucide-react'
import { getApiError } from '../../api/client'
import { createSpecialization, getAllSpecializations, getSpecializations } from '../../api/specializations'
import { Button } from '../../components/ui/button'
import { Card, CardContent } from '../../components/ui/card'
import { Input } from '../../components/ui/input'
import { PageHeader } from '../../components/ui/PageHeader'
import { Pagination } from '../../components/ui/Pagination'
import { ErrorState } from '../../components/ui/States'
import { SearchField } from '../../components/ui/SearchField'
import { Skeleton } from '../../components/ui/spinner'
import { useToast } from '../../components/ui/use-toast'
import { useLanguage } from '../../hooks/useLanguage'
import { usePageTitle } from '../../hooks/usePageTitle'

const GRADIENTS = [
  'from-primary-500 to-primary-700',
  'from-emerald-500 to-teal-600',
  'from-sky-500 to-indigo-600',
  'from-violet-500 to-purple-600',
  'from-rose-500 to-pink-600',
  'from-amber-500 to-orange-600',
]

export function ManageSpecializationsPage() {
  const { tr } = useLanguage()
  usePageTitle(tr('التخصصات الطبية', 'Specializations'))
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [pageNumber, setPageNumber] = useState(1)

  const hasQuery = query.trim().length > 0
  const specsQuery = useQuery({
    queryKey: ['specializations', pageNumber],
    queryFn: () => getSpecializations(pageNumber, 50),
  })
  const allSpecsSearchQuery = useQuery({
    queryKey: ['specializations', 'all'],
    queryFn: getAllSpecializations,
    enabled: hasQuery && (specsQuery.data?.totalPages ?? 1) > 1,
  })

  const create = useMutation({
    mutationFn: createSpecialization,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['specializations'] })
      void queryClient.invalidateQueries({ queryKey: ['clinics'] })
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] })
      setName('')
      setError(null)
      toast(tr('تمت إضافة التخصص بنجاح', 'Specialization added successfully'))
    },
    onError: (error) => setError(getApiError(error, tr('فشل إضافة التخصص', 'Failed to add specialization'))),
  })

  const items = useMemo(() => {
    const term = query.trim()
    const isCrossPage = term.length > 0 && (specsQuery.data?.totalPages ?? 1) > 1
    const list = isCrossPage
      ? (allSpecsSearchQuery.data ?? specsQuery.data?.items ?? [])
      : (specsQuery.data?.items ?? [])
    return term ? list.filter((spec) => spec.name.includes(term) || spec.name.toLowerCase().includes(term.toLowerCase())) : list
  }, [query, specsQuery.data, allSpecsSearchQuery.data])

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        eyebrow={tr('إدارة النظام', 'Administration')}
        title={tr('التخصصات الطبية', 'Specializations')}
        description={tr('أضف التخصصات المتاحة في العيادة ونظّم الأقسام الطبية.', 'Add clinic specializations and organize medical departments.')}
        icon={<Tags className="h-6 w-6" />}
        actions={
          <span className="rounded-full bg-primary-50 px-4 py-2 text-sm font-black text-primary-700 dark:bg-primary-500/10 dark:text-primary-300">
            {specsQuery.data?.totalCount ?? 0} {tr('تخصص', 'specialties')}
          </span>
        }
      />

      <Card className="relative overflow-hidden">
        <span className="pointer-events-none absolute -top-16 -start-10 h-48 w-48 rounded-full bg-primary-100/40 blur-3xl dark:bg-primary-500/10" />
        <CardContent className="relative p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-lg shadow-primary-500/25">
              <Plus className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-black text-ink">{tr('إضافة تخصص جديد', 'Add New Specialization')}</h2>
              <p className="mt-0.5 text-sm text-ink-muted">{tr('مثال: قلب وأوعية دموية، عظام، أسنان', 'e.g. Cardiology, Orthopedics, Dentistry')}</p>
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-xl bg-danger-50 p-3.5 text-sm font-bold text-danger-600 dark:bg-danger-500/10 dark:text-danger-400">{error}</p>
          )}

          <form
            className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-start"
            onSubmit={(event) => {
              event.preventDefault()
              const trimmed = name.trim()
              if (!trimmed) return
              setError(null)
              create.mutate({ name: trimmed })
            }}
          >
            <Input
              label={tr('اسم التخصص', 'Specialization Name')}
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                if (error) setError(null)
              }}
              placeholder={tr('مثال: قلب وأوعية دموية', 'e.g. Cardiology')}
              maxLength={100}
              className="sm:max-w-md"
            />
            <Button type="submit" className="sm:mt-6" loading={create.isPending} disabled={!name.trim()} icon={<Plus className="h-4 w-4" />}>
              {tr('إضافة التخصص', 'Add Specialization')}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-black text-ink">
          <Sparkles className="h-5 w-5 text-primary-500" />
          {tr('التخصصات المسجلة', 'Registered Specializations')}
        </h2>
        <SearchField value={query} onChange={setQuery} label={tr('ابحث عن تخصص', 'Search specializations')} placeholder={tr('ابحث عن تخصص...', 'Search specialization...')} className="w-full sm:max-w-xs" />
      </div>

      {specsQuery.isPending ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
        </div>
      ) : specsQuery.error ? (
        <ErrorState error={specsQuery.error} onRetry={() => void specsQuery.refetch()} />
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line bg-surface/60 py-12 text-center">
          <SearchX className="mx-auto mb-3 h-8 w-8 text-ink-muted" />
          <p className="font-black text-ink">{query ? tr('لا يوجد تخصص بهذا الاسم', 'No specialization matches your search') : tr('لا توجد تخصصات بعد', 'No specializations yet')}</p>
          <p className="mt-1 text-sm text-ink-muted">{query ? tr('جرّب كلمة أخرى.', 'Try another keyword.') : tr('أضف أول تخصص من النموذج أعلاه.', 'Add your first specialization above.')}</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((spec, index) => (
            <div key={spec.id} className="group relative flex items-center gap-3.5 overflow-hidden rounded-2xl border border-line-soft bg-surface p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-lg">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg transition-transform group-hover:scale-105 ${GRADIENTS[index % GRADIENTS.length]}`}>
                <Tags className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black text-ink">{spec.name}</p>
                <p className="mt-0.5 text-[11px] font-bold text-ink-muted">{tr(`رقم ${spec.id}`, `ID #${spec.id}`)}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {specsQuery.data && !hasQuery && (
        <Pagination
          pageNumber={specsQuery.data.pageNumber}
          totalPages={specsQuery.data.totalPages}
          hasPreviousPage={specsQuery.data.hasPreviousPage}
          hasNextPage={specsQuery.data.hasNextPage}
          onPageChange={setPageNumber}
        />
      )}
    </div>
  )
}
