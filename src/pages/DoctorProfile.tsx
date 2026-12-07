import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowUpLeft,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Info,
  ShieldCheck,
  Star,
  Stethoscope,
  Wallet,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { getApiError } from '../api/client'
import { createAppointment } from '../api/appointments'
import { getAvailableSlots, getDoctorsBySpecialization, getDoctorRatings } from '../api/doctors'
import { getCurrentPatient } from '../api/patients'
import { getAllSpecializations } from '../api/specializations'
import { Avatar } from '../components/ui/avatar'
import { Button } from '../components/ui/button'
import { Card, CardContent } from '../components/ui/card'
import { DateStrip } from '../components/ui/DateStrip'
import { Modal } from '../components/ui/Modal'
import { ErrorState } from '../components/ui/States'
import { Skeleton } from '../components/ui/spinner'
import { useToast } from '../components/ui/use-toast'
import { useLanguage } from '../hooks/useLanguage'
import { useToday } from '../hooks/useToday'
import { formatArabicDate, formatShortDate, formatTime, parseDateInput } from '../lib/date'
import { useAuthStore } from '../stores/auth'

interface DoctorInfo {
  id: number
  fullName: string
  specializationName: string
  specializationId?: number
  consultationFee: number
}

const DAYS_AHEAD = 14

export function DoctorProfilePage() {
  const { lang, tr } = useLanguage()
  const { doctorId } = useParams()
  const id = Number(doctorId)
  const validId = Number.isInteger(id) && id > 0
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const { toast } = useToast()

  const stateDoctor = (location.state as DoctorInfo | undefined) ?? null
  const today = useToday()
  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  })
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)

  const specsQuery = useQuery({
    queryKey: ['specializations', 'all'],
    queryFn: getAllSpecializations,
    enabled: validId && !stateDoctor?.specializationId,
  })

  const fallbackQuery = useQuery({
    queryKey: ['doctors', 'lookup', id],
    queryFn: async () => {
      const specs = await getAllSpecializations()
      const doctorLists = await Promise.all(
        specs.map((spec) => getDoctorsBySpecialization(spec.id).then((list) => ({ specId: spec.id, list }))),
      )
      for (const entry of doctorLists) {
        const found = entry.list.find((doctor) => doctor.id === id)
        if (found) return { ...found, specializationId: entry.specId }
      }
      return null
    },
    enabled: !stateDoctor && validId,
  })

  const doctor: DoctorInfo | null = stateDoctor ?? fallbackQuery.data ?? null
  const specializationId =
    doctor?.specializationId ??
    specsQuery.data?.find((spec) => spec.name === doctor?.specializationName)?.id
  const doctorExists = validId && !!doctor

  const dates = useMemo(
    () => Array.from({ length: DAYS_AHEAD }, (_, index) => {
      const date = new Date(today)
      date.setDate(today.getDate() + index)
      return date
    }),
    [today],
  )

  const slotsQuery = useQuery({
    queryKey: ['slots', id, selectedDate],
    queryFn: () => getAvailableSlots(id, selectedDate),
    enabled: doctorExists && !!selectedDate,
  })

  const ratingsQuery = useQuery({
    queryKey: ['ratings', id],
    queryFn: () => getDoctorRatings(id),
    enabled: doctorExists,
  })

  const slotGroups = useMemo(() => {
    const groups = [
      { label: tr('صباحًا', 'Morning'), slots: [] as string[] },
      { label: tr('ظهرًا', 'Afternoon'), slots: [] as string[] },
      { label: tr('مساءً', 'Evening'), slots: [] as string[] },
    ]
    for (const slot of slotsQuery.data ?? []) {
      const parsed = parseDateInput(slot.startTime)
      if (!parsed) continue
      const hour = parsed.getHours()
      groups[hour < 12 ? 0 : hour < 17 ? 1 : 2].slots.push(slot.startTime)
    }
    return groups.filter((group) => group.slots.length > 0)
  }, [slotsQuery.data, tr])

  const ratingCounts = useMemo(() => {
    const counts = [0, 0, 0, 0, 0]
    for (const rating of ratingsQuery.data?.ratings ?? []) {
      const index = Math.round(rating.score) - 1
      if (index >= 0 && index < 5) counts[index] += 1
    }
    return counts
  }, [ratingsQuery.data])

  const booking = useMutation({
    mutationFn: async (startTime: string) => {
      const patient = await getCurrentPatient()
      return createAppointment({
        doctorId: id,
        patientId: patient.id,
        appointmentDateTime: startTime,
      })
    },
    onSuccess: (appointmentId) => {
      queryClient.invalidateQueries({ queryKey: ['slots', id] })
      queryClient.invalidateQueries({ queryKey: ['appointments', 'patient'] })
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] })
      setSelectedSlot(null)
      toast(tr(`تم حجز موعدك بنجاح برقم ${appointmentId}`, `Appointment #${appointmentId} booked successfully`))
    },
    onError: (error) => toast(getApiError(error, tr('فشل الحجز', 'Booking failed')), 'error'),
  })

  function handleSlotClick(startTime: string) {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } })
      return
    }
    if (user.role !== 'Patient') {
      toast(tr('حساب المريض فقط يمكنه الحجز', 'Only patient accounts can book appointments'), 'error')
      return
    }
    setSelectedSlot(startTime)
  }

  if (fallbackQuery.isFetching && !doctor) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-5 w-64" />
        <Skeleton className="h-40 rounded-3xl" />
        <Skeleton className="h-80 rounded-3xl" />
      </div>
    )
  }

  if (!doctor) {
    return <ErrorState error={fallbackQuery.error} fallback={tr('تعذّر العثور على بيانات هذا الطبيب', 'Doctor details could not be found')} />
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <nav className="flex items-center gap-1.5 text-sm" aria-label={tr('مسار التنقل', 'Breadcrumb')}>
        <Link to="/" className="font-bold text-ink-muted transition-colors hover:text-primary-600">{tr('الرئيسية', 'Home')}</Link>
        <ChevronRight className="h-3.5 w-3.5 text-ink-muted rtl:rotate-180" />
        {specializationId ? (
          <Link to={`/specializations/${specializationId}`} className="font-bold text-ink-muted transition-colors hover:text-primary-600">
            {doctor.specializationName}
          </Link>
        ) : (
          <span className="text-ink-muted">{doctor.specializationName}</span>
        )}
        <ChevronRight className="h-3.5 w-3.5 text-ink-muted rtl:rotate-180" />
        <span className="font-black text-ink">{tr(`د. ${doctor.fullName}`, `Dr. ${doctor.fullName}`)}</span>
      </nav>

      {/* Doctor hero */}
      <Card className="relative overflow-hidden">
        <div className="h-1.5 bg-gradient-to-l from-primary-400 via-primary-600 to-teal-800" />
        <span className="pointer-events-none absolute -top-20 -end-16 h-56 w-56 rounded-full bg-primary-100/50 blur-3xl dark:bg-primary-500/10" />
        <CardContent className="relative flex flex-wrap items-center justify-between gap-5 p-6 sm:p-7">
          <div className="flex items-center gap-4 sm:gap-5">
            <Avatar name={doctor.fullName} size="lg" className="h-[4.5rem] w-[4.5rem] text-2xl ring-4 ring-surface" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black text-ink sm:text-3xl">{tr(`د. ${doctor.fullName}`, `Dr. ${doctor.fullName}`)}</h1>
                <span className="flex items-center gap-1 rounded-full bg-primary-50 px-2.5 py-1 text-[10px] font-black text-primary-700 dark:bg-primary-500/10 dark:text-primary-300">
                  <ShieldCheck className="h-3 w-3" /> {tr('موثوق', 'Verified')}
                </span>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-ink-muted">
                <Stethoscope className="h-4 w-4 text-primary-500" />
                {doctor.specializationName}
              </p>
              {ratingsQuery.data && ratingsQuery.data.totalRatings > 0 && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-warning-600 dark:text-warning-400">
                  <Star className="h-4 w-4 fill-warning-500 text-warning-500" />
                  {ratingsQuery.data.averageScore.toFixed(1)}
                  <span className="font-medium text-ink-muted">({ratingsQuery.data.totalRatings} {tr('تقييم', 'reviews')})</span>
                </p>
              )}
            </div>
          </div>
          <div className="rounded-2xl bg-success-50 px-5 py-3 text-center ring-1 ring-success-100 dark:bg-success-500/10 dark:ring-success-500/20">
            <p className="flex items-center justify-center gap-1.5 text-2xl font-black text-success-700 dark:text-success-300">
              <Wallet className="h-5 w-5" />
              {doctor.consultationFee} {tr('ج', 'EGP')}
            </p>
            <p className="mt-0.5 text-[11px] font-bold text-success-700/70 dark:text-success-300/70">{tr('رسوم الكشف', 'Consultation fee')}</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        {/* Booking */}
        <Card>
          <CardContent className="space-y-6 p-6 sm:p-7">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-300">
                <CalendarDays className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-lg font-black text-ink">{tr('اختر موعدك', 'Choose your slot')}</h2>
                <p className="mt-0.5 text-sm text-ink-muted">
                  {user?.role === 'Patient'
                    ? tr('اضغط على الوقت المناسب لحجزه فورًا.', 'Click a time slot to book immediately.')
                    : tr('سجّل دخولك كي تتمكن من الحجز.', 'Sign in to book an appointment.')}
                </p>
              </div>
            </div>

            <DateStrip days={dates} selected={selectedDate} onChange={(value) => { setSelectedDate(value); setSelectedSlot(null) }} />

            {slotsQuery.isPending ? (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-11 rounded-xl" />)}
              </div>
            ) : slotsQuery.error ? (
              <ErrorState error={slotsQuery.error} onRetry={() => void slotsQuery.refetch()} compact />
            ) : slotGroups.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line bg-surface-2/50 px-5 py-10 text-center">
                <CalendarCheck2 className="mx-auto mb-3 h-8 w-8 text-ink-muted" />
                <p className="font-black text-ink">{tr('لا توجد مواعيد متاحة في هذا اليوم', 'No available slots on this day')}</p>
                <p className="mt-1 text-sm text-ink-muted">{tr('جرّب يومًا آخر من الشريط أعلاه.', 'Try another date from the strip above.')}</p>
              </div>
            ) : (
              <div className="space-y-5">
                {slotGroups.map((group) => (
                  <div key={group.label}>
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-black text-ink-muted">
                      <Clock3 className="h-3.5 w-3.5 text-primary-500" />
                      {group.label}
                    </p>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {group.slots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => handleSlotClick(slot)}
                          className="group relative flex items-center justify-center gap-1.5 rounded-xl border border-primary-200 bg-primary-50/60 px-2 py-2.5 text-sm font-black text-primary-700 transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-600 hover:text-white hover:shadow-lg hover:shadow-primary-500/25 dark:border-primary-500/30 dark:bg-primary-500/10 dark:text-primary-300"
                        >
                          <Clock3 className="h-3.5 w-3.5 opacity-70" />
                          {formatTime(slot)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!user && (
              <Button variant="soft" className="w-full" onClick={() => navigate('/login', { state: { from: location.pathname } })}>
                {tr('سجّل دخولك لتفعيل الحجز', 'Sign in to book')}
                <ArrowUpLeft className="h-4 w-4 ltr:-scale-x-100" />
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Side info */}
        <div className="space-y-4">
          <Card>
            <CardContent className="space-y-4 p-5">
              <h3 className="text-sm font-black text-ink">{tr('معلومات سريعة', 'Quick Info')}</h3>
              {[
                { icon: Stethoscope, label: tr('التخصص', 'Specialization'), value: doctor.specializationName },
                { icon: Wallet, label: tr('رسوم الكشف', 'Consultation Fee'), value: `${doctor.consultationFee} ${tr('جنيه', 'EGP')}` },
                { icon: CalendarCheck2, label: tr('مدة الحجز', 'Slot Duration'), value: tr('حسب إعدادات الطبيب', 'Configured by doctor') },
              ].map((row) => (
                <div key={row.label} className="flex items-center gap-3 rounded-xl bg-surface-2 p-3">
                  <row.icon className="h-4 w-4 shrink-0 text-primary-500" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-ink-muted">{row.label}</p>
                    <p className="truncate text-xs font-black text-ink">{row.value}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="rounded-3xl border border-primary-100 bg-gradient-to-bl from-primary-50 to-surface p-5 dark:border-primary-500/20 dark:from-primary-500/10">
            <Info className="h-5 w-5 text-primary-600 dark:text-primary-300" />
            <p className="mt-3 text-sm font-black text-ink">{tr('قبل الحجز', 'Before booking')}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              {tr(
                'تأكد من اختيار الوقت المناسب لك. يمكنك تأجيل الموعد لاحقًا من صفحة حجوزاتك، وسيتم تأكيده من الطبيب.',
                'Make sure the time fits your schedule. You can reschedule later from your appointments page; the doctor will confirm your booking.',
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Ratings */}
      <Card>
        <CardContent className="space-y-6 p-6 sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-warning-50 text-warning-600 dark:bg-warning-500/10 dark:text-warning-400">
              <Star className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-black text-ink">{tr('تقييمات المرضى', 'Patient Reviews')}</h2>
              <p className="text-xs text-ink-muted">{tr('آراء حقيقية بعد إتمام الكشف', 'Verified feedback after completed visits')}</p>
            </div>
          </div>

          {ratingsQuery.isPending ? (
            <Skeleton className="h-32 rounded-2xl" />
          ) : ratingsQuery.data && ratingsQuery.data.totalRatings > 0 ? (
            <>
              <div className="grid gap-5 rounded-3xl bg-gradient-to-l from-warning-50 to-surface p-5 ring-1 ring-warning-100 dark:from-warning-500/10 dark:ring-warning-500/20 sm:grid-cols-[auto_1fr] sm:items-center">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface text-2xl font-black text-warning-600 shadow-sm dark:text-warning-400">
                    {ratingsQuery.data.averageScore.toFixed(1)}
                  </div>
                  <div>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star key={star} className={star <= Math.round(ratingsQuery.data.averageScore) ? 'h-4 w-4 fill-warning-500 text-warning-500' : 'h-4 w-4 text-ink-muted'} />
                      ))}
                    </div>
                    <p className="mt-1 text-xs font-bold text-ink-muted">
                      {tr(`بناءً على ${ratingsQuery.data.totalRatings} تقييم`, `Based on ${ratingsQuery.data.totalRatings} reviews`)}
                    </p>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {[5, 4, 3, 2, 1].map((score) => {
                    const count = ratingCounts[score - 1]
                    const percent = ratingsQuery.data!.ratings.length ? (count / ratingsQuery.data!.ratings.length) * 100 : 0
                    return (
                      <div key={score} className="flex items-center gap-2 text-[11px] font-bold text-ink-muted">
                        <span className="w-3">{score}</span>
                        <Star className="h-3 w-3 fill-warning-400 text-warning-400" />
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                          <div className="h-full rounded-full bg-warning-400 transition-all duration-500" style={{ width: `${percent}%` }} />
                        </div>
                        <span className="w-5 text-end">{count}</span>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {ratingsQuery.data.ratings.map((rating, index) => (
                  <div key={`${rating.patientName}-${index}`} className="rounded-2xl border border-line-soft bg-surface-2/60 p-4 transition-colors hover:bg-surface-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-ink">{rating.patientName}</span>
                      <span className="flex items-center gap-1 text-sm font-black text-warning-600 dark:text-warning-400">
                        {rating.score}
                        <Star className="h-3.5 w-3.5 fill-warning-500 text-warning-500" />
                      </span>
                    </div>
                    {rating.comment && <p className="mt-2 text-sm leading-relaxed text-ink-soft">{rating.comment}</p>}
                    <p className="mt-2 text-[11px] font-bold text-ink-muted">{formatShortDate(rating.createdAt, lang)}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-surface-2/50 px-5 py-10 text-center">
              <Star className="mx-auto mb-2 h-7 w-7 text-ink-muted" />
              <p className="font-black text-ink">{tr('لا توجد تقييمات بعد لهذا الطبيب', 'No reviews yet for this doctor')}</p>
              <p className="mt-1 text-sm text-ink-muted">{tr('ستظهر التقييمات بعد إتمام أول كشف.', 'Reviews will appear after the first completed visit.')}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Modal
        open={!!selectedSlot}
        onClose={() => setSelectedSlot(null)}
        title={tr('تأكيد الحجز', 'Confirm Booking')}
        description={tr('راجع تفاصيل موعدك قبل التأكيد', 'Review your appointment details before confirming')}
        footer={
          <>
            <Button variant="outline" onClick={() => setSelectedSlot(null)}>{tr('رجوع', 'Back')}</Button>
            <Button loading={booking.isPending} onClick={() => selectedSlot && booking.mutate(selectedSlot)} icon={<CheckCircle2 className="h-4 w-4" />}>
              {tr('تأكيد الحجز', 'Confirm Booking')}
            </Button>
          </>
        }
      >
        {selectedSlot && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-2xl bg-surface-2 p-4">
              <Avatar name={doctor.fullName} size="md" />
              <div>
                <p className="font-black text-ink">{tr(`د. ${doctor.fullName}`, `Dr. ${doctor.fullName}`)}</p>
                <p className="text-xs font-bold text-ink-muted">{doctor.specializationName}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-line-soft p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-ink-muted"><CalendarDays className="h-3.5 w-3.5" /> {tr('التاريخ', 'Date')}</p>
                <p className="mt-1 text-sm font-black text-ink">{formatArabicDate(`${selectedDate}T00:00:00`, lang)}</p>
              </div>
              <div className="rounded-2xl border border-line-soft p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-ink-muted"><Clock3 className="h-3.5 w-3.5" /> {tr('الوقت', 'Time')}</p>
                <p className="mt-1 text-sm font-black text-ink">{formatTime(selectedSlot)}</p>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-primary-50 px-4 py-3 dark:bg-primary-500/10">
              <span className="text-xs font-bold text-primary-700 dark:text-primary-300">{tr('رسوم الكشف', 'Consultation Fee')}</span>
              <span className="text-sm font-black text-primary-800 dark:text-primary-200">{doctor.consultationFee} {tr('جنيه', 'EGP')}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
