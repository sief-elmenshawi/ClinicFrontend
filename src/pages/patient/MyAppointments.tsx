import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CalendarCheck2,
  CalendarClock,
  CalendarX2,
  CheckCircle2,
  ClipboardList,
  NotebookPen,
  Star,
  Trash2,
} from 'lucide-react'
import {
  cancelAppointment,
  getPatientAppointments,
  rateDoctor,
  rescheduleAppointment,
} from '../../api/appointments'
import { getApiError } from '../../api/client'
import { Avatar } from '../../components/ui/avatar'
import { StatusBadge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Card, CardContent } from '../../components/ui/card'
import { Input } from '../../components/ui/input'
import { Modal } from '../../components/ui/Modal'
import { PageHeader } from '../../components/ui/PageHeader'
import { EmptyState, ErrorState } from '../../components/ui/States'
import { StatCard } from '../../components/ui/StatCard'
import { Skeleton } from '../../components/ui/spinner'
import { useToast } from '../../components/ui/use-toast'
import { useCurrentPatient } from '../../hooks/useCurrentPatient'
import { useLanguage } from '../../hooks/useLanguage'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDateWithTime, formatTime, parseDateInput } from '../../lib/date'
import { cn } from '../../lib/utils'
import { AppointmentStatus, type AppointmentDto } from '../../types'

type Filter = 'all' | 'upcoming' | 'completed' | 'cancelled'

const actionable = (status: number) =>
  status === AppointmentStatus.Pending || status === AppointmentStatus.Confirmed

function localDateTimeValue(offsetMinutes = 0) {
  const date = new Date(Date.now() + offsetMinutes * 60_000)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function MyAppointmentsPage() {
  const { lang, tr } = useLanguage()
  usePageTitle(tr('حجوزاتي', 'My Appointments'))
  const {
    data: patient,
    isPending: loadingPatient,
    isError: isPatientError,
    error: patientError,
    refetch: refetchPatient,
  } = useCurrentPatient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { toast } = useToast()

  const [filter, setFilter] = useState<Filter>('all')
  const [rescheduling, setRescheduling] = useState<AppointmentDto | null>(null)
  const [newDateTime, setNewDateTime] = useState('')
  const [cancelling, setCancelling] = useState<AppointmentDto | null>(null)
  const [rating, setRating] = useState<AppointmentDto | null>(null)
  const [score, setScore] = useState(5)
  const [comment, setComment] = useState('')

  const appointmentsQuery = useQuery({
    queryKey: ['appointments', 'patient', patient?.id],
    queryFn: () => getPatientAppointments(patient!.id),
    enabled: patient !== undefined,
  })

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['appointments', 'patient'] })
    void queryClient.invalidateQueries({ queryKey: ['slots'] })
    void queryClient.invalidateQueries({ queryKey: ['ratings'] })
    void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] })
  }

  const cancel = useMutation({
    mutationFn: cancelAppointment,
    onSuccess: () => { invalidate(); setCancelling(null); toast(tr('تم إلغاء الحجز بنجاح', 'Appointment cancelled successfully')) },
    onError: (error) => toast(getApiError(error, tr('فشل إلغاء الحجز', 'Failed to cancel appointment')), 'error'),
  })

  const reschedule = useMutation({
    mutationFn: rescheduleAppointment,
    onSuccess: () => { invalidate(); setRescheduling(null); setNewDateTime(''); toast(tr('تم تأجيل الموعد بنجاح', 'Appointment rescheduled successfully')) },
    onError: (error) => toast(getApiError(error, tr('فشل تغيير الموعد', 'Failed to reschedule appointment')), 'error'),
  })

  const rate = useMutation({
    mutationFn: rateDoctor,
    onSuccess: () => { invalidate(); setRating(null); setComment(''); toast(tr('شكرًا لك! تم إرسال تقييمك', 'Thank you! Your review has been submitted')) },
    onError: (error) => toast(getApiError(error, tr('فشل إرسال التقييم', 'Failed to submit review')), 'error'),
  })

  const filters: { value: Filter; label: string }[] = [
    { value: 'all', label: tr('الكل', 'All') },
    { value: 'upcoming', label: tr('القادمة', 'Upcoming') },
    { value: 'completed', label: tr('المكتملة', 'Completed') },
    { value: 'cancelled', label: tr('الملغية', 'Cancelled') },
  ]

  const items = appointmentsQuery.data ?? []
  const upcoming = items.filter((item) => actionable(item.status))
  const completed = items.filter((item) => item.status === AppointmentStatus.Completed)
  const cancelled = items.filter((item) => item.status === AppointmentStatus.Cancelled || item.status === AppointmentStatus.NoShow)

  const visible =
    filter === 'upcoming' ? upcoming :
    filter === 'completed' ? completed :
    filter === 'cancelled' ? cancelled :
    items

  if (loadingPatient) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-16 w-80 rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-3xl" />)}</div>
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    )
  }

  if (isPatientError || !patient) {
    return (
      <ErrorState
        error={patientError}
        onRetry={() => void refetchPatient()}
        fallback={tr('لم يتم العثور على بروفايل المريض المرتبط بهذا الحساب', 'No patient profile found for this account')}
      />
    )
  }

  if (appointmentsQuery.isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-16 w-80 rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-3xl" />)}</div>
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        eyebrow={tr('مساحة المريض', 'Patient Portal')}
        title={tr('حجوزاتي', 'My Appointments')}
        description={tr('تابع مواعيدك، أجّل ما تحتاج منه، وقيّم طبيبك بعد الكشف.', 'Track your visits, reschedule when needed, and rate your doctor after completion.')}
        icon={<ClipboardList className="h-6 w-6" />}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={tr('إجمالي الحجوزات', 'Total Appointments')} value={items.length} icon={CalendarCheck2} tone="primary" />
        <StatCard label={tr('مواعيد قادمة', 'Upcoming')} value={upcoming.length} hint={tr('بانتظار التأكيد أو مؤكدة', 'Pending or confirmed')} icon={CalendarClock} tone="amber" />
        <StatCard label={tr('كشوفات مكتملة', 'Completed')} value={completed.length} icon={CheckCircle2} tone="emerald" />
        <StatCard label={tr('ملغية / غياب', 'Cancelled / No-Show')} value={cancelled.length} icon={CalendarX2} tone="rose" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {filters.map((item) => {
          const count = item.value === 'all' ? items.length : item.value === 'upcoming' ? upcoming.length : item.value === 'completed' ? completed.length : cancelled.length
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              className={cn(
                'flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-black transition-all',
                filter === item.value
                  ? 'bg-primary-600 text-white shadow-md shadow-primary-500/25'
                  : 'bg-surface text-ink-soft ring-1 ring-line hover:text-primary-600',
              )}
            >
              {item.label}
              <span className={cn('rounded-full px-1.5 text-[10px]', filter === item.value ? 'bg-white/20' : 'bg-surface-2')}>{count}</span>
            </button>
          )
        })}
      </div>

      {appointmentsQuery.error ? (
        <ErrorState error={appointmentsQuery.error} onRetry={() => void appointmentsQuery.refetch()} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title={items.length === 0 ? tr('لا توجد حجوزات حاليًا', 'No appointments yet') : tr('لا توجد مواعيد في هذا التصنيف', 'No appointments in this filter')}
          description={items.length === 0 ? tr('ابدأ باختيار تخصص وطبيب واحجز موعدك.', 'Pick a specialization and doctor to book your first appointment.') : tr('جرّب تصنيفًا آخر.', 'Try selecting a different filter.')}
          action={items.length === 0 ? <Button onClick={() => navigate('/')} icon={<CalendarCheck2 className="h-4 w-4" />}>{tr('تصفّح التخصصات', 'Browse Specializations')}</Button> : undefined}
        />
      ) : (
        <div className="space-y-4">
          {visible.map((appointment) => {
            const canAct = actionable(appointment.status)
            const parsedDate = parseDateInput(appointment.appointmentDateTime)
            return (
              <Card key={appointment.id} className="overflow-hidden">
                <div className={cn('h-1 w-full', appointment.status === AppointmentStatus.Completed ? 'bg-success-500' : appointment.status === AppointmentStatus.Cancelled || appointment.status === AppointmentStatus.NoShow ? 'bg-danger-400' : 'bg-primary-500')} />
                <CardContent className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-start gap-4">
                    <span className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-lg shadow-primary-500/20">
                      <span className="text-xl font-black leading-none">{parsedDate ? parsedDate.getDate() : '—'}</span>
                      <span className="mt-1 text-[10px] font-bold text-primary-100">{formatTime(appointment.appointmentDateTime)}</span>
                    </span>
                    <Avatar name={appointment.doctorName} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-black text-ink">{tr(`د. ${appointment.doctorName}`, `Dr. ${appointment.doctorName}`)}</p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs font-bold text-ink-muted">
                        <CalendarClock className="h-3.5 w-3.5 text-primary-500" />
                        {formatDateWithTime(appointment.appointmentDateTime, lang)}
                      </p>
                      {appointment.notes && (
                        <p className="mt-3 rounded-xl bg-surface-2 px-3 py-2 text-xs leading-relaxed text-ink-soft">{appointment.notes}</p>
                      )}
                    </div>
                    <StatusBadge status={appointment.status} />
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line-soft pt-4">
                    {canAct && (
                      <>
                        <Button
                          size="sm"
                          variant="soft"
                          onClick={() => { setRescheduling(appointment); setNewDateTime(localDateTimeValue(60)) }}
                          icon={<CalendarX2 className="h-4 w-4" />}
                        >
                          {tr('تأجيل الموعد', 'Reschedule')}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setCancelling(appointment)} icon={<Trash2 className="h-4 w-4" />}>
                          {tr('إلغاء الحجز', 'Cancel')}
                        </Button>
                      </>
                    )}
                    {appointment.status === AppointmentStatus.Completed && (
                      <Button size="sm" variant="soft" onClick={() => { setRating(appointment); setScore(5); setComment('') }} icon={<Star className="h-4 w-4 text-warning-500" />}>
                        {tr('تقييم الطبيب', 'Rate Doctor')}
                      </Button>
                    )}
                    <span className="ms-auto text-[11px] font-bold text-ink-muted">{tr(`رقم الحجز #${appointment.id}`, `Booking #${appointment.id}`)}</span>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Reschedule */}
      <Modal
        open={!!rescheduling}
        onClose={() => setRescheduling(null)}
        title={tr('تأجيل الموعد', 'Reschedule Appointment')}
        description={`${tr('د.', 'Dr.')} ${rescheduling?.doctorName ?? ''} — ${rescheduling ? formatDateWithTime(rescheduling.appointmentDateTime, lang) : ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setRescheduling(null)}>{tr('إلغاء', 'Cancel')}</Button>
            <Button
              loading={reschedule.isPending}
              disabled={!newDateTime}
              onClick={() => {
                if (!rescheduling) return
                const parsed = parseDateInput(newDateTime)
                if (!parsed || parsed.getTime() <= Date.now()) {
                  toast(tr('اختر موعدًا قادمًا صالحًا', 'Please choose a valid future date and time'), 'error')
                  return
                }
                reschedule.mutate({
                  appointmentId: rescheduling.id,
                  newDateTime: newDateTime.length === 16 ? `${newDateTime}:00` : newDateTime,
                })
              }}
              icon={<CalendarClock className="h-4 w-4" />}
            >
              {tr('تأكيد التأجيل', 'Confirm Reschedule')}
            </Button>
          </>
        }
      >
        <Input
          label={tr('الموعد الجديد', 'New Date & Time')}
          type="datetime-local"
          min={localDateTimeValue()}
          value={newDateTime}
          onChange={(event) => setNewDateTime(event.target.value)}
          hint={tr('اختر وقتًا داخل ساعات عمل الطبيب. سيُعاد تأكيد الموعد من الطبيب.', 'Pick a time within the doctor working hours. The doctor will re-confirm.')}
        />
      </Modal>

      {/* Cancel */}
      <Modal
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        title={tr('إلغاء الحجز', 'Cancel Appointment')}
        description={tr('تأكيد إلغاء الموعد', 'Confirm appointment cancellation')}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelling(null)}>{tr('الاحتفاظ بالموعد', 'Keep Appointment')}</Button>
            <Button variant="danger" loading={cancel.isPending} onClick={() => cancelling && cancel.mutate(cancelling.id)} icon={<Trash2 className="h-4 w-4" />}>
              {tr('تأكيد الإلغاء', 'Confirm Cancel')}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-soft">
          {tr('هل تريد إلغاء موعدك مع', 'Do you want to cancel your appointment with')}{' '}
          <span className="font-black text-ink">{tr(`د. ${cancelling?.doctorName ?? ''}`, `Dr. ${cancelling?.doctorName ?? ''}`)}</span>؟{' '}
          {tr('لا يمكن التراجع عن هذا الإجراء.', 'This action cannot be undone.')}
        </p>
      </Modal>

      {/* Rating */}
      <Modal
        open={!!rating}
        onClose={() => setRating(null)}
        title={tr('قيّم طبيبك', 'Rate Your Doctor')}
        description={`${tr('شاركنا رأيك في د.', 'Share your experience with Dr.')} ${rating?.doctorName ?? ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setRating(null)}>{tr('إلغاء', 'Cancel')}</Button>
            <Button
              loading={rate.isPending}
              onClick={() => rating && rate.mutate({ appointmentId: rating.id, score, comment: comment.trim() || null })}
              icon={<NotebookPen className="h-4 w-4" />}
            >
              {tr('إرسال التقييم', 'Submit Review')}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setScore(star)}
                aria-label={tr(`${star} نجوم`, `${star} stars`)}
                className="transition-transform hover:scale-110 active:scale-95"
              >
                <Star className={cn('h-8 w-8', star <= score ? 'fill-warning-500 text-warning-500' : 'text-ink-muted')} />
              </button>
            ))}
            <span className="ms-2 text-sm font-black text-warning-600 dark:text-warning-400">{score} {tr('من 5', 'of 5')}</span>
          </div>
          <label className="block space-y-1.5">
            <span className="block text-xs font-black text-ink-soft">{tr('تعليقك (اختياري)', 'Your review (optional)')}</span>
            <textarea
              value={comment}
              maxLength={500}
              rows={3}
              onChange={(event) => setComment(event.target.value)}
              placeholder={tr('كيف كانت تجربتك مع الطبيب؟', 'How was your visit with the doctor?')}
              className="w-full rounded-xl border border-line bg-surface p-3 text-sm text-ink shadow-sm outline-none transition-all placeholder:text-ink-muted focus:border-primary-400 focus:ring-4 focus:ring-primary-500/12"
            />
            <span className="block text-end text-[11px] font-bold text-ink-muted">{comment.length}/500</span>
          </label>
        </div>
      </Modal>
    </div>
  )
}
