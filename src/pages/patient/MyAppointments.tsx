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
import { formatDateWithTime, formatTime, parseDateInput } from '../../lib/date'
import { cn } from '../../lib/utils'
import { AppointmentStatus, type AppointmentDto } from '../../types'

type Filter = 'all' | 'upcoming' | 'completed' | 'cancelled'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'الكل' },
  { value: 'upcoming', label: 'القادمة' },
  { value: 'completed', label: 'المكتملة' },
  { value: 'cancelled', label: 'الملغية' },
]

const actionable = (status: number) =>
  status === AppointmentStatus.Pending || status === AppointmentStatus.Confirmed

function localDateTimeValue(offsetMinutes = 0) {
  const date = new Date(Date.now() + offsetMinutes * 60_000)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function MyAppointmentsPage() {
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
    onSuccess: () => { invalidate(); setCancelling(null); toast('تم إلغاء الحجز بنجاح') },
    onError: (error) => toast(getApiError(error, 'فشل إلغاء الحجز'), 'error'),
  })

  const reschedule = useMutation({
    mutationFn: rescheduleAppointment,
    onSuccess: () => { invalidate(); setRescheduling(null); setNewDateTime(''); toast('تم تأجيل الموعد بنجاح') },
    onError: (error) => toast(getApiError(error, 'فشل تغيير الموعد'), 'error'),
  })

  const rate = useMutation({
    mutationFn: rateDoctor,
    onSuccess: () => { invalidate(); setRating(null); setComment(''); toast('شكرًا لك! تم إرسال تقييمك') },
    onError: (error) => toast(getApiError(error, 'فشل إرسال التقييم'), 'error'),
  })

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
        fallback="لم يتم العثور على بروفايل المريض المرتبط بهذا الحساب"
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
        eyebrow="مساحة المريض"
        title="حجوزاتي"
        description="تابع مواعيدك، أجّل ما تحتاج منه، وقيّم طبيبك بعد الكشف."
        icon={<ClipboardList className="h-6 w-6" />}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="إجمالي الحجوزات" value={items.length} icon={CalendarCheck2} tone="primary" />
        <StatCard label="مواعيد قادمة" value={upcoming.length} hint="بانتظار التأكيد أو مؤكدة" icon={CalendarClock} tone="amber" />
        <StatCard label="كشوفات مكتملة" value={completed.length} icon={CheckCircle2} tone="emerald" />
        <StatCard label="ملغية / غياب" value={cancelled.length} icon={CalendarX2} tone="rose" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((item) => {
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
          title={items.length === 0 ? 'لا توجد حجوزات حاليًا' : 'لا توجد مواعيد في هذا التصنيف'}
          description={items.length === 0 ? 'ابدأ باختيار تخصص وطبيب واحجز موعدك.' : 'جرّب تصنيفًا آخر.'}
          action={items.length === 0 ? <Button onClick={() => navigate('/')} icon={<CalendarCheck2 className="h-4 w-4" />}>تصفّح التخصصات</Button> : undefined}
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
                      <p className="truncate text-base font-black text-ink">د. {appointment.doctorName}</p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs font-bold text-ink-muted">
                        <CalendarClock className="h-3.5 w-3.5 text-primary-500" />
                        {formatDateWithTime(appointment.appointmentDateTime)}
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
                          تأجيل الموعد
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setCancelling(appointment)} icon={<Trash2 className="h-4 w-4" />}>
                          إلغاء الحجز
                        </Button>
                      </>
                    )}
                    {appointment.status === AppointmentStatus.Completed && (
                      <Button size="sm" variant="soft" onClick={() => { setRating(appointment); setScore(5); setComment('') }} icon={<Star className="h-4 w-4 text-warning-500" />}>
                        تقييم الطبيب
                      </Button>
                    )}
                    <span className="ms-auto text-[11px] font-bold text-ink-muted">رقم الحجز #{appointment.id}</span>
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
        title="تأجيل الموعد"
        description={`د. ${rescheduling?.doctorName ?? ''} — ${rescheduling ? formatDateWithTime(rescheduling.appointmentDateTime) : ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setRescheduling(null)}>إلغاء</Button>
            <Button
              loading={reschedule.isPending}
              disabled={!newDateTime}
              onClick={() => {
                if (!rescheduling) return
                const parsed = parseDateInput(newDateTime)
                if (!parsed || parsed.getTime() <= Date.now()) {
                  toast('اختر موعدًا قادمًا صالحًا', 'error')
                  return
                }
                reschedule.mutate({
                  appointmentId: rescheduling.id,
                  newDateTime: newDateTime.length === 16 ? `${newDateTime}:00` : newDateTime,
                })
              }}
              icon={<CalendarClock className="h-4 w-4" />}
            >
              تأكيد التأجيل
            </Button>
          </>
        }
      >
        <Input
          label="الموعد الجديد"
          type="datetime-local"
          min={localDateTimeValue()}
          value={newDateTime}
          onChange={(event) => setNewDateTime(event.target.value)}
          hint="اختر وقتًا داخل ساعات عمل الطبيب. سيُعاد تأكيد الموعد من الطبيب."
        />
      </Modal>

      {/* Cancel */}
      <Modal
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        title="إلغاء الحجز"
        description="تأكيد إلغاء الموعد"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelling(null)}>الاحتفاظ بالموعد</Button>
            <Button variant="danger" loading={cancel.isPending} onClick={() => cancelling && cancel.mutate(cancelling.id)} icon={<Trash2 className="h-4 w-4" />}>
              تأكيد الإلغاء
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-soft">
          هل تريد إلغاء موعدك مع <span className="font-black text-ink">د. {cancelling?.doctorName}</span>؟ لا يمكن التراجع عن هذا الإجراء.
        </p>
      </Modal>

      {/* Rating */}
      <Modal
        open={!!rating}
        onClose={() => setRating(null)}
        title="قيّم طبيبك"
        description={`شاركنا رأيك في د. ${rating?.doctorName ?? ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setRating(null)}>إلغاء</Button>
            <Button
              loading={rate.isPending}
              onClick={() => rating && rate.mutate({ appointmentId: rating.id, score, comment: comment.trim() || null })}
              icon={<NotebookPen className="h-4 w-4" />}
            >
              إرسال التقييم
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
                aria-label={`${star} نجوم`}
                className="transition-transform hover:scale-110 active:scale-95"
              >
                <Star className={cn('h-8 w-8', star <= score ? 'fill-warning-500 text-warning-500' : 'text-ink-muted')} />
              </button>
            ))}
            <span className="ms-2 text-sm font-black text-warning-600 dark:text-warning-400">{score} من 5</span>
          </div>
          <label className="block space-y-1.5">
            <span className="block text-xs font-black text-ink-soft">تعليقك (اختياري)</span>
            <textarea
              value={comment}
              maxLength={500}
              rows={3}
              onChange={(event) => setComment(event.target.value)}
              placeholder="كيف كانت تجربتك مع الطبيب؟"
              className="w-full rounded-xl border border-line bg-surface p-3 text-sm text-ink shadow-sm outline-none transition-all placeholder:text-ink-muted focus:border-primary-400 focus:ring-4 focus:ring-primary-500/12"
            />
            <span className="block text-end text-[11px] font-bold text-ink-muted">{comment.length}/500</span>
          </label>
        </div>
      </Modal>
    </div>
  )
}
