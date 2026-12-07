import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { useState, type ReactNode } from 'react'
import {
  CalendarOff,
  ChevronDown,
  Clock,
  Filter,
  Plus,
  SearchX,
  Trash2,
  UserRoundPlus,
  Users,
  Wallet,
} from 'lucide-react'
import {
  addUnavailability,
  addWorkingHour,
  createDoctor,
  deleteDoctor,
  getAllDoctors,
  getAllDoctorsUnpaged,
  type DoctorListItemDto,
} from '../../api/doctors'
import { getAllSpecializations } from '../../api/specializations'
import { getApiError } from '../../api/client'
import { Avatar } from '../../components/ui/avatar'
import { Button } from '../../components/ui/button'
import { Card, CardContent } from '../../components/ui/card'
import { Input } from '../../components/ui/input'
import { Modal } from '../../components/ui/Modal'
import { PageHeader } from '../../components/ui/PageHeader'
import { Pagination } from '../../components/ui/Pagination'
import { ErrorState, EmptyState } from '../../components/ui/States'
import { SearchField } from '../../components/ui/SearchField'
import { Skeleton } from '../../components/ui/spinner'
import { useToast } from '../../components/ui/use-toast'
import { useLanguage } from '../../hooks/useLanguage'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/utils'

const INPUT_CLASS =
  'h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm font-medium text-ink shadow-sm outline-none transition-all placeholder:font-normal placeholder:text-ink-muted hover:border-primary-300 focus:border-primary-400 focus:ring-4 focus:ring-primary-500/12'

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('block space-y-1.5', className)}>
      <span className="block text-xs font-black text-ink-soft">{label}</span>
      {children}
    </label>
  )
}

const EMPTY_DOCTOR_FORM = {
  fullName: '',
  email: '',
  password: '',
  specializationId: '',
  consultationFee: '',
}

export function ManageDoctorsPage() {
  const { tr } = useLanguage()
  usePageTitle(tr('إدارة الأطباء', 'Manage Doctors'))
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const dayOptions = [
    { value: 0, label: tr('الأحد', 'Sun') },
    { value: 1, label: tr('الاثنين', 'Mon') },
    { value: 2, label: tr('الثلاثاء', 'Tue') },
    { value: 3, label: tr('الأربعاء', 'Wed') },
    { value: 4, label: tr('الخميس', 'Thu') },
    { value: 5, label: tr('الجمعة', 'Fri') },
    { value: 6, label: tr('السبت', 'Sat') },
  ]

  const [pageNumber, setPageNumber] = useState(1)
  const specsQuery = useQuery({ queryKey: ['specializations', 'all'], queryFn: getAllSpecializations })
  const doctorsQuery = useQuery({
    queryKey: ['doctors', 'all', pageNumber],
    queryFn: () => getAllDoctors(pageNumber, 50),
  })

  const [query, setQuery] = useState('')
  const [specFilter, setSpecFilter] = useState('all')
  const hasFilters = query.trim().length > 0 || specFilter !== 'all'
  const allDoctorsSearchQuery = useQuery({
    queryKey: ['doctors', 'all-search'],
    queryFn: getAllDoctorsUnpaged,
    enabled: hasFilters && (doctorsQuery.data?.totalPages ?? 1) > 1,
  })
  const [createOpen, setCreateOpen] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [doctorForm, setDoctorForm] = useState(EMPTY_DOCTOR_FORM)

  const [activeDoctor, setActiveDoctor] = useState<number | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DoctorListItemDto | null>(null)
  const [hourForm, setHourForm] = useState({ dayOfWeek: 0, startTime: '09:00', endTime: '17:00', slotDurationMinutes: 30 })
  const [unavailForm, setUnavailForm] = useState({ date: '', reason: '' })

  const openCreateModal = () => {
    setDoctorForm(EMPTY_DOCTOR_FORM)
    setCreateError(null)
    setCreateOpen(true)
  }

  const closeCreateModal = () => {
    setDoctorForm(EMPTY_DOCTOR_FORM)
    setCreateError(null)
    setCreateOpen(false)
  }

  const invalidateDoctors = () => {
    void queryClient.invalidateQueries({ queryKey: ['doctors'] })
    void queryClient.invalidateQueries({ queryKey: ['slots'] })
    void queryClient.invalidateQueries({ queryKey: ['clinics'] })
    void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] })
  }

  const createMutation = useMutation({
    mutationFn: createDoctor,
    onSuccess: () => {
      invalidateDoctors()
      closeCreateModal()
      toast(tr('تمت إضافة الطبيب بنجاح', 'Doctor added successfully'))
    },
    onError: (error) => setCreateError(getApiError(error, tr('فشل إضافة الطبيب', 'Failed to add doctor'))),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteDoctor,
    onSuccess: () => {
      invalidateDoctors()
      setDeleteTarget(null)
      toast(tr('تم حذف الطبيب', 'Doctor removed'))
    },
    onError: (error) => toast(getApiError(error, tr('فشل حذف الطبيب', 'Failed to remove doctor')), 'error'),
  })

  const workingHourMutation = useMutation({
    mutationFn: addWorkingHour,
    onSuccess: () => {
      invalidateDoctors()
      toast(tr('تمت إضافة ساعات العمل', 'Working hours saved'))
    },
    onError: (error) => toast(getApiError(error, tr('فشل إضافة ساعات العمل', 'Failed to save working hours')), 'error'),
  })

  const unavailMutation = useMutation({
    mutationFn: addUnavailability,
    onSuccess: () => {
      invalidateDoctors()
      setUnavailForm({ date: '', reason: '' })
      toast(tr('تم تسجيل الإجازة', 'Leave recorded'))
    },
    onError: (error) => toast(getApiError(error, tr('فشل تسجيل الإجازة', 'Failed to record leave')), 'error'),
  })

  const specializations = specsQuery.data ?? []
  const isCrossPageSearch = hasFilters && (doctorsQuery.data?.totalPages ?? 1) > 1
  const allDoctors = isCrossPageSearch
    ? (allDoctorsSearchQuery.data ?? doctorsQuery.data?.items ?? [])
    : (doctorsQuery.data?.items ?? [])
  const totalDoctorsCount = doctorsQuery.data?.totalCount ?? allDoctors.length
  const term = query.trim()
  const doctors = allDoctors.filter((doctor) => {
    const matchesQuery = !term || doctor.fullName.includes(term) || doctor.fullName.toLowerCase().includes(term.toLowerCase()) || doctor.specializationName.includes(term)
    const matchesSpec = specFilter === 'all' || String(doctor.specializationName) === specFilter
    return matchesQuery && matchesSpec
  })

  const toggleDoctor = (id: number) => {
    setActiveDoctor((current) => (current === id ? null : id))
    setHourForm({ dayOfWeek: 0, startTime: '09:00', endTime: '17:00', slotDurationMinutes: 30 })
    setUnavailForm({ date: '', reason: '' })
  }

  const isLoading = specsQuery.isPending || doctorsQuery.isPending
  const error = specsQuery.error ?? doctorsQuery.error

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        eyebrow={tr('إدارة النظام', 'Administration')}
        title={tr('إدارة الأطباء', 'Manage Doctors')}
        description={tr('أضف أطباء جدد واضبط ساعات العمل والإجازات لكل طبيب.', 'Add doctors and configure working hours and time off.')}
        icon={<UserRoundPlus className="h-6 w-6" />}
        actions={
          <Button onClick={openCreateModal} icon={<Plus className="h-4 w-4" />}>
            {tr('إضافة طبيب', 'Add Doctor')}
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28 rounded-3xl" />)}
        </div>
      ) : error ? (
        <ErrorState error={error} onRetry={() => { void specsQuery.refetch(); void doctorsQuery.refetch() }} />
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row">
            <SearchField value={query} onChange={setQuery} label={tr('ابحث عن طبيب', 'Search doctors')} placeholder={tr('ابحث باسم الطبيب أو التخصص...', 'Search by name or specialization...')} className="flex-1" />
            <label className="flex items-center gap-2 text-sm font-bold text-ink-soft">
              <Filter className="h-4 w-4 text-primary-500" />
              <span className="sr-only">{tr('تصفية حسب التخصص', 'Filter by specialization')}</span>
              <select value={specFilter} onChange={(event) => setSpecFilter(event.target.value)} className={cn(INPUT_CLASS, 'sm:w-56')}>
                <option value="all">{tr('كل التخصصات', 'All specializations')}</option>
                {specializations.map((spec) => <option key={spec.id} value={spec.name}>{spec.name}</option>)}
              </select>
            </label>
          </div>

          <div className="flex items-center gap-2 text-sm font-bold text-ink-muted">
            <Users className="h-4 w-4 text-primary-500" />
            {tr(`${doctors.length} من ${totalDoctorsCount} طبيب`, `${doctors.length} of ${totalDoctorsCount} doctors`)}
          </div>

          {doctors.length === 0 ? (
            allDoctors.length === 0 ? (
              <EmptyState icon={UserRoundPlus} title={tr('لا يوجد أطباء بعد', 'No doctors yet')} description={tr('ابدأ بإضافة أول طبيب إلى العيادة.', 'Start by adding your first doctor.')} action={<Button onClick={openCreateModal} icon={<Plus className="h-4 w-4" />}>{tr('إضافة طبيب', 'Add Doctor')}</Button>} />
            ) : (
              <div className="rounded-3xl border border-dashed border-line bg-surface/60 py-12 text-center">
                <SearchX className="mx-auto mb-3 h-8 w-8 text-ink-muted" />
                <p className="font-black text-ink">{tr('لا توجد نتائج مطابقة', 'No matching results')}</p>
                <p className="mt-1 text-sm text-ink-muted">{tr('جرّب كلمة بحث أو تخصصًا آخر.', 'Try a different keyword or specialization.')}</p>
              </div>
            )
          ) : (
            <div className="space-y-4">
              {doctors.map((doctor) => (
                <Card key={doctor.id} className="overflow-hidden">
                  <CardContent className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex min-w-0 items-center gap-3.5">
                        <Avatar name={doctor.fullName} size="lg" />
                        <div className="min-w-0">
                          <p className="truncate text-base font-black text-ink">{tr(`د. ${doctor.fullName}`, `Dr. ${doctor.fullName}`)}</p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-bold text-ink-muted">
                            <span>{doctor.specializationName}</span>
                            <span className="h-1 w-1 rounded-full bg-ink-muted" />
                            <span className="flex items-center gap-1 font-black text-success-600 dark:text-success-400">
                              <Wallet className="h-3.5 w-3.5" />
                              {doctor.consultationFee} {tr('ج', 'EGP')}
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button size="sm" variant="outline" onClick={() => toggleDoctor(doctor.id)} icon={<Clock className="h-4 w-4" />}>
                          {tr('ساعات العمل', 'Working Hours')}
                          <ChevronDown className={cn('h-4 w-4 transition-transform', activeDoctor === doctor.id && 'rotate-180')} />
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setDeleteTarget(doctor)} icon={<Trash2 className="h-4 w-4" />}>
                          {tr('حذف', 'Delete')}
                        </Button>
                      </div>
                    </div>

                    {activeDoctor === doctor.id && (
                      <div className="mt-5 grid animate-fade-in gap-4 border-t border-line-soft pt-5 lg:grid-cols-2">
                        <div className="space-y-4 rounded-2xl bg-surface-2 p-4">
                          <h3 className="flex items-center gap-2 text-sm font-black text-ink">
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-300"><Clock className="h-4 w-4" /></span>
                            {tr('إضافة ساعات عمل', 'Add Working Hours')}
                          </h3>
                          <div>
                            <p className="mb-2 text-xs font-black text-ink-soft">{tr('اليوم', 'Day')}</p>
                            <div className="flex flex-wrap gap-1.5">
                              {dayOptions.map((day) => (
                                <button
                                  key={day.value}
                                  type="button"
                                  onClick={() => setHourForm((form) => ({ ...form, dayOfWeek: day.value }))}
                                  className={cn(
                                    'rounded-lg px-2.5 py-1.5 text-[11px] font-black transition-colors',
                                    hourForm.dayOfWeek === day.value
                                      ? 'bg-primary-600 text-white shadow-sm'
                                      : 'bg-surface text-ink-muted hover:text-primary-600',
                                  )}
                                >
                                  {day.label}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <Field label={tr('البداية', 'Start')}>
                              <input type="time" className={INPUT_CLASS} value={hourForm.startTime} onChange={(event) => setHourForm((form) => ({ ...form, startTime: event.target.value }))} />
                            </Field>
                            <Field label={tr('النهاية', 'End')}>
                              <input type="time" className={INPUT_CLASS} value={hourForm.endTime} onChange={(event) => setHourForm((form) => ({ ...form, endTime: event.target.value }))} />
                            </Field>
                            <Field label={tr('الموعد (د)', 'Slot (min)')}>
                              <input type="number" min={10} max={120} className={INPUT_CLASS} value={hourForm.slotDurationMinutes} onChange={(event) => setHourForm((form) => ({ ...form, slotDurationMinutes: Number(event.target.value) }))} />
                            </Field>
                          </div>
                          <Button
                            size="sm"
                            loading={workingHourMutation.isPending}
                            onClick={() => {
                              if (!hourForm.startTime || !hourForm.endTime) {
                                toast(tr('حدّد وقت البداية والنهاية', 'Select start and end times'), 'error')
                                return
                              }
                              if (hourForm.startTime >= hourForm.endTime) {
                                toast(tr('وقت النهاية يجب أن يكون بعد وقت البداية', 'End time must be after start time'), 'error')
                                return
                              }
                              if (!Number.isInteger(hourForm.slotDurationMinutes) || hourForm.slotDurationMinutes < 10 || hourForm.slotDurationMinutes > 120) {
                                toast(tr('مدة الموعد يجب أن تكون بين 10 و 120 دقيقة', 'Slot duration must be between 10 and 120 minutes'), 'error')
                                return
                              }
                              workingHourMutation.mutate({
                                doctorId: doctor.id,
                                dayOfWeek: hourForm.dayOfWeek,
                                startTime: `${hourForm.startTime}:00`,
                                endTime: `${hourForm.endTime}:00`,
                                slotDurationMinutes: hourForm.slotDurationMinutes,
                              })
                            }}
                          >
                            {tr('حفظ ساعات العمل', 'Save Working Hours')}
                          </Button>
                        </div>

                        <div className="space-y-4 rounded-2xl bg-danger-50/60 p-4 ring-1 ring-inset ring-danger-100 dark:bg-danger-500/5 dark:ring-danger-500/15">
                          <h3 className="flex items-center gap-2 text-sm font-black text-ink">
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface text-danger-500 shadow-sm"><CalendarOff className="h-4 w-4" /></span>
                            {tr('تسجيل إجازة', 'Add Time Off')}
                          </h3>
                          <div className="grid gap-2 sm:grid-cols-2">
                            <Field label={tr('التاريخ', 'Date')}>
                              <input
                                type="date"
                                min={format(new Date(), 'yyyy-MM-dd')}
                                className={INPUT_CLASS}
                                value={unavailForm.date}
                                onChange={(event) => setUnavailForm((form) => ({ ...form, date: event.target.value }))}
                              />
                            </Field>
                            <Field label={tr('السبب (اختياري)', 'Reason (optional)')}>
                              <input
                                maxLength={300}
                                className={INPUT_CLASS}
                                placeholder={tr('مثال: إجازة سنوية', 'e.g. Annual leave')}
                                value={unavailForm.reason}
                                onChange={(event) => setUnavailForm((form) => ({ ...form, reason: event.target.value }))}
                              />
                            </Field>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            loading={unavailMutation.isPending}
                            disabled={!unavailForm.date}
                            onClick={() => unavailMutation.mutate({ doctorId: doctor.id, date: unavailForm.date, reason: unavailForm.reason.trim() || null })}
                          >
                            {tr('تسجيل الإجازة', 'Record Leave')}
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {doctorsQuery.data && !hasFilters && (
            <Pagination
              pageNumber={doctorsQuery.data.pageNumber}
              totalPages={doctorsQuery.data.totalPages}
              hasPreviousPage={doctorsQuery.data.hasPreviousPage}
              hasNextPage={doctorsQuery.data.hasNextPage}
              onPageChange={(nextPage) => {
                setActiveDoctor(null)
                setPageNumber(nextPage)
              }}
            />
          )}
        </>
      )}

      {/* Create doctor modal */}
      <Modal
        open={createOpen}
        onClose={closeCreateModal}
        title={tr('إضافة طبيب جديد', 'Add New Doctor')}
        description={tr('أنشئ حساب الطبيب وحدد تخصصه ورسوم الكشف', 'Create a doctor account with specialization and fee')}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={closeCreateModal}>{tr('إلغاء', 'Cancel')}</Button>
            <Button form="create-doctor-form" type="submit" loading={createMutation.isPending} icon={<Plus className="h-4 w-4" />}>{tr('إضافة الطبيب', 'Add Doctor')}</Button>
          </>
        }
      >
        <form
          id="create-doctor-form"
          onSubmit={(event) => {
            event.preventDefault()
            const fullName = doctorForm.fullName.trim()
            const email = doctorForm.email.trim()
            const specializationId = Number(doctorForm.specializationId)
            const consultationFee = Number(doctorForm.consultationFee)

            if (fullName.length < 3) {
              setCreateError(tr('اسم الطبيب يجب أن يكون 3 أحرف على الأقل', 'Doctor name must be at least 3 characters'))
              return
            }
            if (!Number.isInteger(specializationId) || specializationId <= 0) {
              setCreateError(tr('اختر تخصصًا صالحًا', 'Please choose a valid specialization'))
              return
            }
            if (!Number.isFinite(consultationFee) || consultationFee < 0) {
              setCreateError(tr('أدخل رسوم كشف صالحة', 'Enter a valid consultation fee'))
              return
            }

            setCreateError(null)
            createMutation.mutate({
              fullName,
              email,
              password: doctorForm.password,
              specializationId,
              consultationFee,
            })
          }}
          className="space-y-4"
        >
          {createError && <p role="alert" className="rounded-xl bg-danger-50 p-3 text-sm font-bold text-danger-600 dark:bg-danger-500/10 dark:text-danger-400">{createError}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label={tr('الاسم الكامل', 'Full Name')} required value={doctorForm.fullName} onChange={(event) => setDoctorForm((form) => ({ ...form, fullName: event.target.value }))} placeholder={tr('د. أحمد محمد', 'Dr. Ahmed Mohamed')} />
            <Input label={tr('البريد الإلكتروني', 'Email')} type="email" required value={doctorForm.email} onChange={(event) => setDoctorForm((form) => ({ ...form, email: event.target.value }))} placeholder="doctor@clinic.com" />
            <Input label={tr('كلمة المرور', 'Password')} type="password" required minLength={6} value={doctorForm.password} onChange={(event) => setDoctorForm((form) => ({ ...form, password: event.target.value }))} placeholder={tr('6 أحرف على الأقل', 'At least 6 characters')} />
            <Input label={tr('رسوم الكشف (ج)', 'Consultation Fee (EGP)')} type="number" required min={0} icon={<Wallet className="h-4 w-4" />} value={doctorForm.consultationFee} onChange={(event) => setDoctorForm((form) => ({ ...form, consultationFee: event.target.value }))} placeholder="200" />
            <Field label={tr('التخصص', 'Specialization')} className="sm:col-span-2">
              <select required className={INPUT_CLASS} value={doctorForm.specializationId} onChange={(event) => setDoctorForm((form) => ({ ...form, specializationId: event.target.value }))}>
                <option value="" disabled>{tr('اختر التخصص', 'Select specialization')}</option>
                {specializations.map((spec) => <option key={spec.id} value={spec.id}>{spec.name}</option>)}
              </select>
            </Field>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title={tr('حذف الطبيب', 'Delete Doctor')}
        description={tr('هذا الإجراء لا يمكن التراجع عنه', 'This action cannot be undone')}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>{tr('إلغاء', 'Cancel')}</Button>
            <Button variant="danger" loading={deleteMutation.isPending} onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)} icon={<Trash2 className="h-4 w-4" />}>
              {tr('تأكيد الحذف', 'Confirm Delete')}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-soft">
          {tr('هل تريد حذف', 'Do you want to delete')}{' '}
          <span className="font-black text-ink">{tr(`د. ${deleteTarget?.fullName ?? ''}`, `Dr. ${deleteTarget?.fullName ?? ''}`)}</span>{' '}
          {tr('من العيادة؟ سيتم إخفاؤه من قائمة الأطباء المتاحين.', 'from the clinic? They will be hidden from available doctors.')}
        </p>
      </Modal>
    </div>
  )
}
