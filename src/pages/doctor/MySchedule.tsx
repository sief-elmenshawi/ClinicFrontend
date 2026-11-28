import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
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
  getDoctorAppointments,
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
import { EmptyState, ErrorState } from '../../components/ui/States'
import { StatCard } from '../../components/ui/StatCard'
import { Skeleton } from '../../components/ui/spinner'
import { useToast } from '../../components/ui/use-toast'
import { AppointmentStatus, type AppointmentDto } from '../../types'
import { useCurrentDoctor } from '../../hooks/useCurrentDoctor'
import { cn } from '../../lib/utils'
import { formatDateWithTime, formatTime } from '../../lib/date'

type Filter = 'all' | 'active' | 'completed' | 'cancelled'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'الكل' },
  { value: 'active', label: 'نشطة' },
  { value: 'completed', label: 'مكتملة' },
  { value: 'cancelled', label: 'ملغية / غياب' },
]

export function DoctorSchedulePage() {
  const { data: doctor, isPending: loadingDoctor, isError } = useCurrentDoctor()
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const [today] = useState(() => new Date())
  const [selectedDate, setSelectedDate] = useState(() => format(today, 'yyyy-MM-dd'))
  const [filter, setFilter] = useState<Filter>('all')
  const [notesTarget, setNotesTarget] = useState<AppointmentDto | null>(null)
  const [notes, setNotes] = useState('')

  const dates = useMemo(
    () => Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today)
      date.setDate(today.getDate() + index)
      return date
    }),
    [today],
  )

  const appointmentsQuery = useQuery({
    queryKey: ['appointments', 'doctor', doctor?.id, selectedDate],
    queryFn: () => getDoctorAppointments(doctor!.id, selectedDate, 1, 100),
    enabled: doctor !== undefined,
  })

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['appointments', 'doctor', doctor?.id, selectedDate] })
    void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] })
    void queryClient.invalidateQueries({ queryKey: ['notifications'] })
  }

  const complete = useMutation({
    mutationFn: ({ id, notes }: { id: number; notes: string }) => completeAppointment(id, notes),
    onSuccess: () => { invalidate(); setNotesTarget(null); setNotes(''); toast('تم تأكيد الكشف وإتمام الحجز') },
    onError: (error) => toast(getApiError(error, 'فشل إتمام الحجز'), 'error'),
  })

  const confirm = useMutation({
    mutationFn: confirmAppointment,
    onSuccess: () => { invalidate(); toast('تم تأكيد الموعد وإشعار المريض') },
    onError: (error) => toast(getApiError(error, 'فشل تأكيد الموعد'), 'error'),
  })

  const noShow = useMutation({
    mutationFn: markAppointmentNoShow,
    onSuccess: () => { invalidate(); toast('تم تسجيل عدم حضور المريض') },
    onError: (error) => toast(getApiError(error, 'فشل تسجيل الغياب'), 'error'),
  })

  const items = appointmentsQuery.data ?? []
  const activeCount = items.filter((a) => a.status === AppointmentStatus.Pending || a.status === AppointmentStatus.Confirmed).length
  const completedCount = items.filter((a) => a.status === AppointmentStatus.Completed).length

  const visible = items.filter((appointment) => {
    if (filter === 'active') return appointment.status === AppointmentStatus.Pending || appointment.status === AppointmentStatus.Confirmed
    if (filter === 'completed') return appointment.status === AppointmentStatus.Completed
    if (filter === 'cancelled') return appointment.status === AppointmentStatus.Cancelled || appointment.status === AppointmentStatus.NoShow
    return true
  })

  const busy = complete.isPending || confirm.isPending || noShow.isPending

  if (loadingDoctor || appointmentsQuery.isPending) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-16 w-72 rounded-2xl" />
        <div className="flex gap-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-11 w-28 rounded-2xl" />)}</div>
        <Skeleton className="h-32 rounded-3xl" />
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    )
  }

  if (isError || !doctor) {
    return (
      <EmptyState
        icon={Stethoscope}
        title="لا يوجد بروفايل طبيب مرتبط بهذا الحساب"
        description="تواصل مع مدير النظام لربط حسابك ببيانات الطبيب."
      />
    )
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        eyebrow="مساحة الطبيب"
        title="جدول الحجوزات"
        description={`مرحبًا د. ${doctor.fullName} — تابع مواعيد هذا اليوم وأدرها بسهولة.`}
        icon={<CalendarCheck2 className="h-6 w-6" />}
        actions={
          <span className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-4 py-2 text-sm font-black text-primary-700 dark:bg-primary-500/10 dark:text-primary-300">
            <Clock3 className="h-4 w-4" />
            {activeCount} موعد نشط
          </span>
        }
      />

      <DateStrip days={dates} selected={selectedDate} onChange={setSelectedDate} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="حجوزات اليوم" value={items.length} hint={format(new Date(selectedDate + 'T00:00:00'), 'EEEE d/M')} icon={CalendarClock} tone="primary" />
        <StatCard label="مواعيد نشطة" value={activeCount} hint="معلقة ومؤكدة" icon={Clock3} tone="amber" />
        <StatCard label="كشوفات مكتملة" value={completedCount} hint="تم إتمامها اليوم" icon={ClipboardCheck} tone="emerald" />
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((item) => (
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
          title={items.length === 0 ? 'لا توجد حجوزات في هذا اليوم' : 'لا توجد مواعيد في هذا التصنيف'}
          description={items.length === 0 ? 'اختر يومًا آخر أو انتظر حجوزات جديدة.' : 'جرّب تصنيفًا آخر.'}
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
                      مريض · حجز رقم {appointment.id}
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
                          <Button size="sm" variant="soft" disabled={busy} loading={confirm.isPending} onClick={() => confirm.mutate(appointment.id)} icon={<CheckCircle2 className="h-4 w-4" />}>
                            تأكيد
                          </Button>
                        )}
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() => { setNotesTarget(appointment); setNotes('') }}
                          icon={<ClipboardCheck className="h-4 w-4" />}
                        >
                          تم الكشف
                        </Button>
                        <Button size="sm" variant="ghost" disabled={busy} loading={noShow.isPending} onClick={() => noShow.mutate(appointment.id)} icon={<CircleSlash2 className="h-4 w-4" />}>
                          لم يحضر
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

      <Modal
        open={!!notesTarget}
        onClose={() => setNotesTarget(null)}
        title="تأكيد إتمام الكشف"
        description="أضف ملاحظات الكشف للمريض (مطلوبة)"
        footer={
          <>
            <Button variant="outline" onClick={() => setNotesTarget(null)}>إلغاء</Button>
            <Button
              loading={complete.isPending}
              disabled={!notes.trim()}
              onClick={() => notesTarget && complete.mutate({ id: notesTarget.id, notes: notes.trim() })}
              icon={<CheckCircle2 className="h-4 w-4" />}
            >
              حفظ وإتمام
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-2xl bg-surface-2 p-4 text-sm">
            <p className="font-black text-ink">{notesTarget?.patientName}</p>
            <p className="mt-0.5 text-xs font-bold text-ink-muted">
              {notesTarget && formatDateWithTime(notesTarget.appointmentDateTime)}
            </p>
          </div>
          <label className="block space-y-1.5">
            <span className="block text-xs font-black text-ink-soft">ملاحظات الكشف</span>
            <textarea
              value={notes}
              maxLength={500}
              rows={4}
              autoFocus
              onChange={(event) => setNotes(event.target.value)}
              placeholder="اكتب ملاحظاتك للمريض..."
              className="w-full rounded-xl border border-line bg-surface p-3 text-sm text-ink shadow-sm outline-none transition-all placeholder:text-ink-muted focus:border-primary-400 focus:ring-4 focus:ring-primary-500/12"
            />
            <span className="block text-end text-[11px] font-bold text-ink-muted">{notes.length}/500</span>
          </label>
        </div>
      </Modal>
    </div>
  )
}
