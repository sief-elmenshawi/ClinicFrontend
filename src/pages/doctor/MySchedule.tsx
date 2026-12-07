import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { ar, enUS } from 'date-fns/locale'
import {
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  CircleSlash2,
  ClipboardCheck,
  Clock3,
  Stethoscope,
  UserRound,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  completeAppointment,
  confirmAppointment,
  getDoctorAppointmentsPage,
  markAppointmentNoShow,
} from '../../api/appointments'
import { getApiError } from '../../api/client'
import { Avatar } from '../../components/ui/avatar'
import { StatusBadge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Card, CardContent } from '../../components/ui/card'
import { DateStrip } from '../../components/ui/DateStrip'
import { Modal } from '../../components/ui/Modal'
import { PageHeader } from '../../components/ui/PageHeader'
import { Pagination } from '../../components/ui/Pagination'
import { EmptyState, ErrorState } from '../../components/ui/States'
import { StatCard } from '../../components/ui/StatCard'
import { Skeleton } from '../../components/ui/spinner'
import { useToast } from '../../components/ui/use-toast'
import { AppointmentStatus, type AppointmentDto, type PagedResult } from '../../types'
import { useCurrentDoctor } from '../../hooks/useCurrentDoctor'
import { useLanguage } from '../../hooks/useLanguage'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useSyncedDate, useToday } from '../../hooks/useToday'
import { cn } from '../../lib/utils'
import { formatDateWithTime, formatTime } from '../../lib/date'

type Filter = 'all' | 'active' | 'completed' | 'cancelled'

export function DoctorSchedulePage() {
  const { lang, tr } = useLanguage()
  usePageTitle(tr('جدول الحجوزات', 'Schedule'))
  const {
    data: doctor,
    isPending: loadingDoctor,
    isError: isDoctorError,
    error: doctorError,
    refetch: refetchDoctor,
  } = useCurrentDoctor()
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const today = useToday()
  const [selectedDate, setSelectedDate] = useSyncedDate(today)
  const [pageNumber, setPageNumber] = useState(1)
  const [filter, setFilter] = useState<Filter>('all')
  const [notesTarget, setNotesTarget] = useState<AppointmentDto | null>(null)
  const [notes, setNotes] = useState('')
  const [noShowTarget, setNoShowTarget] = useState<AppointmentDto | null>(null)

  const dates = useMemo(
    () => Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today)
      date.setDate(today.getDate() + index)
      return date
    }),
    [today],
  )

  const appointmentsQuery = useQuery({
    queryKey: ['appointments', 'doctor', doctor?.id, selectedDate, pageNumber],
    queryFn: () => getDoctorAppointmentsPage(doctor!.id, selectedDate, pageNumber, 50),
    enabled: doctor !== undefined,
  })

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['appointments', 'doctor'] })
    void queryClient.invalidateQueries({ queryKey: ['appointments', 'patient'] })
    void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] })
    void queryClient.invalidateQueries({ queryKey: ['notifications'] })
  }

  const complete = useMutation({
    mutationFn: ({ id, notes }: { id: number; notes: string }) => completeAppointment(id, notes),
    onSuccess: () => { invalidate(); setNotesTarget(null); setNotes(''); toast(tr('تم تأكيد الكشف وإتمام الحجز', 'Consultation completed')) },
    onError: (error) => toast(getApiError(error, tr('فشل إتمام الحجز', 'Failed to complete appointment')), 'error'),
  })

  const confirm = useMutation({
    mutationFn: confirmAppointment,
    onMutate: async (appointmentId) => {
      const key = ['appointments', 'doctor', doctor?.id, selectedDate, pageNumber]
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<PagedResult<AppointmentDto>>(key)
      if (previous) {
        queryClient.setQueryData<PagedResult<AppointmentDto>>(key, {
          ...previous,
          items: previous.items.map((item) =>
            item.id === appointmentId ? { ...item, status: AppointmentStatus.Confirmed } : item,
          ),
        })
      }
      return { key, previous }
    },
    onSuccess: () => { toast(tr('تم تأكيد الموعد وإشعار المريض', 'Appointment confirmed and patient notified')) },
    onError: (error, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(context.key, context.previous)
      }
      toast(getApiError(error, tr('فشل تأكيد الموعد', 'Failed to confirm appointment')), 'error')
    },
    onSettled: () => { invalidate() },
  })

  const noShow = useMutation({
    mutationFn: markAppointmentNoShow,
    onSuccess: () => { invalidate(); setNoShowTarget(null); toast(tr('تم تسجيل عدم حضور المريض', 'Marked as no-show')) },
    onError: (error) => toast(getApiError(error, tr('فشل تسجيل الغياب', 'Failed to mark no-show')), 'error'),
  })

  const filters: { value: Filter; label: string }[] = [
    { value: 'all', label: tr('الكل', 'All') },
    { value: 'active', label: tr('نشطة', 'Active') },
    { value: 'completed', label: tr('مكتملة', 'Completed') },
    { value: 'cancelled', label: tr('ملغية / غياب', 'Cancelled / No-Show') },
  ]

  const items = appointmentsQuery.data?.items ?? []
  const activeCount = items.filter((a) => a.status === AppointmentStatus.Pending || a.status === AppointmentStatus.Confirmed).length
  const completedCount = items.filter((a) => a.status === AppointmentStatus.Completed).length

  const visible = items.filter((appointment) => {
    if (filter === 'active') return appointment.status === AppointmentStatus.Pending || appointment.status === AppointmentStatus.Confirmed
    if (filter === 'completed') return appointment.status === AppointmentStatus.Completed
    if (filter === 'cancelled') return appointment.status === AppointmentStatus.Cancelled || appointment.status === AppointmentStatus.NoShow
    return true
  })

  const busy = complete.isPending || confirm.isPending || noShow.isPending

  if (loadingDoctor) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-16 w-72 rounded-2xl" />
        <div className="flex gap-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-11 w-28 rounded-2xl" />)}</div>
        <Skeleton className="h-32 rounded-3xl" />
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    )
  }

  if (isDoctorError) {
    return (
      <ErrorState
        error={doctorError}
        onRetry={() => void refetchDoctor()}
        fallback={tr('تعذّر تحميل بيانات الطبيب', 'Failed to load doctor profile')}
      />
    )
  }

  if (!doctor) {
    return (
      <EmptyState
        icon={Stethoscope}
        title={tr('لا يوجد بروفايل طبيب مرتبط بهذا الحساب', 'No doctor profile linked to this account')}
        description={tr('تواصل مع مدير النظام لربط حسابك ببيانات الطبيب.', 'Contact an administrator to link your account.')}
      />
    )
  }

  if (appointmentsQuery.isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-16 w-72 rounded-2xl" />
        <div className="flex gap-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-11 w-28 rounded-2xl" />)}</div>
        <Skeleton className="h-32 rounded-3xl" />
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        eyebrow={tr('مساحة الطبيب', 'Doctor Portal')}
        title={tr('جدول الحجوزات', 'Schedule')}
        description={tr(`مرحبًا د. ${doctor.fullName} — تابع مواعيد هذا اليوم وأدرها بسهولة.`, `Welcome Dr. ${doctor.fullName} — manage today's appointments effortlessly.`)}
        icon={<CalendarCheck2 className="h-6 w-6" />}
        actions={
          <span className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-4 py-2 text-sm font-black text-primary-700 dark:bg-primary-500/10 dark:text-primary-300">
            <Clock3 className="h-4 w-4" />
            {activeCount} {tr('موعد نشط', 'active')}
          </span>
        }
      />

      <DateStrip days={dates} selected={selectedDate} onChange={(date) => { setSelectedDate(date); setPageNumber(1) }} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={tr('حجوزات اليوم', "Day's Bookings")} value={items.length} hint={format(new Date(selectedDate + 'T00:00:00'), lang === 'ar' ? 'EEEE d/M' : 'EEE, MMM d', { locale: lang === 'ar' ? ar : enUS })} icon={CalendarClock} tone="primary" />
        <StatCard label={tr('مواعيد نشطة', 'Active')} value={activeCount} hint={tr('معلقة ومؤكدة', 'Pending & confirmed')} icon={Clock3} tone="amber" />
        <StatCard label={tr('كشوفات مكتملة', 'Completed')} value={completedCount} hint={tr('تم إتمامها اليوم', 'Completed on this day')} icon={ClipboardCheck} tone="emerald" />
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            className={cn(
              'rounded-full px-4 py-1.5 text-xs font-black transition-all',
              filter === item.value
                ? 'bg-primary-600 text-white shadow-md shadow-primary-500/25'
                : 'bg-surface text-ink-soft ring-1 ring-line hover:text-primary-600',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {appointmentsQuery.error ? (
        <ErrorState error={appointmentsQuery.error} onRetry={() => void appointmentsQuery.refetch()} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title={items.length === 0 ? tr('لا توجد حجوزات في هذا اليوم', 'No bookings for this day') : tr('لا توجد مواعيد في هذا التصنيف', 'No bookings in this filter')}
          description={items.length === 0 ? tr('اختر يومًا آخر أو انتظر حجوزات جديدة.', 'Select another day or wait for new bookings.') : tr('جرّب تصنيفًا آخر.', 'Try a different filter.')}
        />
      ) : (
        <div className="space-y-3">
          {visible.map((appointment) => {
            const isPending = appointment.status === AppointmentStatus.Pending
            const isConfirmed = appointment.status === AppointmentStatus.Confirmed
            const canAct = isPending || isConfirmed
            return (
              <Card key={appointment.id} className="overflow-hidden transition-all duration-200 hover:border-primary-200">
                <CardContent className="flex flex-wrap items-center gap-4 p-5">
                  <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-primary-50 text-primary-700 ring-1 ring-primary-100 dark:bg-primary-500/10 dark:text-primary-300 dark:ring-primary-500/20">
                    <span className="text-sm font-black">{formatTime(appointment.appointmentDateTime)}</span>
                  </span>
                  <Avatar name={appointment.patientName} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-black text-ink">{appointment.patientName}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs font-bold text-ink-muted">
                      <UserRound className="h-3.5 w-3.5" />
                      {tr(`مريض · حجز رقم ${appointment.id}`, `Patient · Booking #${appointment.id}`)}
                    </p>
                    {appointment.notes && (
                      <p className="mt-2 rounded-xl bg-surface-2 px-3 py-2 text-xs leading-relaxed text-ink-soft">{appointment.notes}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={appointment.status} />
                    {canAct && (
                      <>
                        {isPending && (
                          <Button
                            size="sm"
                            variant="soft"
                            disabled={busy}
                            loading={confirm.isPending && confirm.variables === appointment.id}
                            onClick={() => confirm.mutate(appointment.id)}
                            icon={<CheckCircle2 className="h-4 w-4" />}
                          >
                            {tr('تأكيد', 'Confirm')}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() => { setNotesTarget(appointment); setNotes('') }}
                          icon={<ClipboardCheck className="h-4 w-4" />}
                        >
                          {tr('تم الكشف', 'Complete')}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busy}
                          loading={noShow.isPending && noShow.variables === appointment.id}
                          onClick={() => setNoShowTarget(appointment)}
                          icon={<CircleSlash2 className="h-4 w-4" />}
                        >
                          {tr('لم يحضر', 'No Show')}
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {appointmentsQuery.data && (
        <Pagination
          pageNumber={appointmentsQuery.data.pageNumber}
          totalPages={appointmentsQuery.data.totalPages}
          hasPreviousPage={appointmentsQuery.data.hasPreviousPage}
          hasNextPage={appointmentsQuery.data.hasNextPage}
          onPageChange={setPageNumber}
        />
      )}

      <Modal
        open={!!noShowTarget}
        onClose={() => setNoShowTarget(null)}
        title={tr('تأكيد عدم الحضور', 'Confirm No-Show')}
        description={tr('هذا الإجراء يُنهي الحجز ولا يمكن التراجع عنه', 'This action closes the booking and cannot be undone')}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setNoShowTarget(null)}>{tr('إلغاء', 'Cancel')}</Button>
            <Button
              variant="danger"
              loading={noShow.isPending}
              onClick={() => noShowTarget && noShow.mutate(noShowTarget.id)}
              icon={<CircleSlash2 className="h-4 w-4" />}
            >
              {tr('تأكيد عدم الحضور', 'Confirm No-Show')}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-soft">
          {tr('هل تريد تسجيل عدم حضور المريض', 'Mark patient')}{' '}
          <span className="font-black text-ink">{noShowTarget?.patientName}</span>{' '}
          {tr('لموعده؟', 'as no-show?')}
        </p>
      </Modal>

      <Modal
        open={!!notesTarget}
        onClose={() => setNotesTarget(null)}
        title={tr('تأكيد إتمام الكشف', 'Complete Consultation')}
        description={tr('أضف ملاحظات الكشف للمريض (مطلوبة)', 'Add visit notes for the patient (required)')}
        footer={
          <>
            <Button variant="outline" onClick={() => setNotesTarget(null)}>{tr('إلغاء', 'Cancel')}</Button>
            <Button
              loading={complete.isPending}
              disabled={!notes.trim()}
              onClick={() => notesTarget && complete.mutate({ id: notesTarget.id, notes: notes.trim() })}
              icon={<CheckCircle2 className="h-4 w-4" />}
            >
              {tr('حفظ وإتمام', 'Save & Complete')}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-2xl bg-surface-2 p-4 text-sm">
            <p className="font-black text-ink">{notesTarget?.patientName}</p>
            <p className="mt-0.5 text-xs font-bold text-ink-muted">
              {notesTarget && formatDateWithTime(notesTarget.appointmentDateTime, lang)}
            </p>
          </div>
          <label className="block space-y-1.5">
            <span className="block text-xs font-black text-ink-soft">{tr('ملاحظات الكشف', 'Visit Notes')}</span>
            <textarea
              value={notes}
              maxLength={500}
              rows={4}
              autoFocus
              onChange={(event) => setNotes(event.target.value)}
              placeholder={tr('اكتب ملاحظاتك للمريض...', 'Write your notes for the patient...')}
              className="w-full rounded-xl border border-line bg-surface p-3 text-sm text-ink shadow-sm outline-none transition-all placeholder:text-ink-muted focus:border-primary-400 focus:ring-4 focus:ring-primary-500/12"
            />
            <span className="block text-end text-[11px] font-bold text-ink-muted">{notes.length}/500</span>
          </label>
        </div>
      </Modal>
    </div>
  )
}
