import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import {
  ArrowLeft,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  HeartPulse,
  LayoutDashboard,
  Settings2,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Tags,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { getAdminDashboard } from '../../api/adminDashboard'
import { Avatar } from '../../components/ui/avatar'
import { Badge, type BadgeProps } from '../../components/ui/badge'
import { DateStrip } from '../../components/ui/DateStrip'
import { SectionHeading } from '../../components/ui/PageHeader'
import { ErrorState } from '../../components/ui/States'
import { StatCard } from '../../components/ui/StatCard'
import { Skeleton } from '../../components/ui/spinner'
import { useLanguage } from '../../hooks/useLanguage'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useSyncedDate, useToday } from '../../hooks/useToday'
import { useAuthStore } from '../../stores/auth'
import { formatArabicDate, formatTime } from '../../lib/date'

export function DashboardPage() {
  const { lang, tr } = useLanguage()
  usePageTitle(tr('لوحة التحكم', 'Admin Dashboard'))
  const email = useAuthStore((s) => s.user?.email)
  const today = useToday()
  const [selectedDate, setSelectedDate] = useSyncedDate(today)

  const doctorStatus: Record<string, { label: string; variant: BadgeProps['variant'] }> = {
    Working: { label: tr('يعمل', 'Working'), variant: 'primary' },
    Free: { label: tr('متاح', 'Free'), variant: 'success' },
    Absent: { label: tr('غائب', 'Absent'), variant: 'danger' },
    Off: { label: tr('إجازة', 'Off'), variant: 'neutral' },
  }

  const days = useMemo(
    () => Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today)
      date.setDate(today.getDate() + index)
      return date
    }),
    [today],
  )

  const dashboardQuery = useQuery({
    queryKey: ['admin-dashboard', selectedDate],
    queryFn: () => getAdminDashboard(selectedDate),
  })

  const overview = dashboardQuery.data?.overview
  const waiting = dashboardQuery.data?.waitingList ?? []
  const doctorsToday = dashboardQuery.data?.doctorsToday ?? []

  const statusBreakdown = overview
    ? [
        { label: tr('معلقة', 'Pending'), value: overview.pendingCount, tone: 'bg-warning-400' },
        { label: tr('مؤكدة', 'Confirmed'), value: overview.confirmedCount, tone: 'bg-primary-500' },
        { label: tr('مكتملة', 'Completed'), value: overview.completedCount, tone: 'bg-success-500' },
        { label: tr('ملغية', 'Cancelled'), value: overview.cancelledCount, tone: 'bg-neutral-400' },
        { label: tr('لم يحضر', 'No Show'), value: overview.noShowCount, tone: 'bg-danger-500' },
      ]
    : []

  return (
    <div className="space-y-7 animate-fade-in-up">
      {/* Welcome banner */}
      <section className="relative overflow-hidden rounded-[2rem] p-7 text-white shadow-xl shadow-primary-900/15 sm:p-9">
        <div className="mesh absolute inset-0" />
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-10" />
        <span className="pointer-events-none absolute -bottom-20 -start-16 h-56 w-56 rounded-full bg-white/10 blur-3xl animate-float" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold ring-1 ring-white/15 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              {tr('لوحة التحكم', 'Admin Dashboard')}
            </span>
            <h1 className="mt-4 text-2xl font-black sm:text-3xl">
              {tr(`أهلًا بك، ${email?.split('@')[0] ?? 'أدمن'} 👋`, `Welcome, ${email?.split('@')[0] ?? 'Admin'} 👋`)}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/75">
              {tr(
                'نظرة شاملة على حجوزات اليوم وأطباء العيادة، وكل ما تحتاجه لإدارة النظام من مكان واحد.',
                "Overview of today's appointments, active doctors, and clinic operations in one place.",
              )}
            </p>
          </div>
          <div className="rounded-2xl bg-white/12 px-5 py-3 text-center backdrop-blur ring-1 ring-white/15">
            <p className="text-[11px] font-bold text-white/70">
              {selectedDate === format(today, 'yyyy-MM-dd') ? tr('تاريخ اليوم', "Today's Date") : tr('التاريخ المحدد', 'Selected Date')}
            </p>
            <p className="mt-1 flex items-center gap-2 text-sm font-black">
              <CalendarDays className="h-4 w-4" />
              {formatArabicDate(`${selectedDate}T00:00:00`, lang)}
            </p>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionHeading title={tr('نظرة اليوم', 'Daily Overview')} description={tr('بيانات مباشرة من لوحة التحكم', 'Live clinic metrics')} />
        <DateStrip days={days} selected={selectedDate} onChange={setSelectedDate} />
      </div>

      {dashboardQuery.isPending ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-36 rounded-3xl" />)}
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Skeleton className="h-80 rounded-3xl" />
            <Skeleton className="h-80 rounded-3xl" />
            <Skeleton className="h-80 rounded-3xl" />
          </div>
        </div>
      ) : dashboardQuery.error || !overview ? (
        <ErrorState error={dashboardQuery.error} onRetry={() => void dashboardQuery.refetch()} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label={tr('حجوزات اليوم', "Day's Appointments")} value={overview.totalAppointments} hint={tr('إجمالي المواعيد المسجلة', 'Total scheduled bookings')} icon={CalendarCheck2} tone="primary" />
            <StatCard label={tr('بانتظار التأكيد', 'Pending Confirmation')} value={overview.pendingCount} hint={tr('تحتاج متابعة الطبيب', 'Awaiting doctor confirmation')} icon={Clock3} tone="amber" />
            <StatCard label={tr('مكتملة', 'Completed')} value={overview.completedCount} hint={tr('كشوفات تمت بنجاح', 'Consultations completed')} icon={CheckCircle2} tone="emerald" />
            <StatCard label={tr('إيرادات اليوم', 'Daily Revenue')} value={`${overview.todayRevenue.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')} ${tr('ج', 'EGP')}`} hint={tr('من الكشوفات المكتملة', 'From completed visits')} icon={Wallet} tone="violet" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label={tr('الأطباء', 'Doctors')} value={overview.doctorsCount} hint={tr('كوادر طبية مسجلة', 'Registered medical staff')} icon={Stethoscope} tone="sky" to="/admin/doctors" />
            <StatCard label={tr('المرضى', 'Patients')} value={overview.patientsCount} hint={tr('حسابات مرضى نشطة', 'Active patient accounts')} icon={Users} tone="rose" />
            <StatCard label={tr('العيادات', 'Clinics')} value={overview.clinicsCount} hint={tr('عيادات مسجلة في النظام', 'Registered clinics')} icon={Tags} tone="primary" to="/admin/specializations" />
            <StatCard label={tr('أطباء يعملون', 'Doctors On Duty')} value={`${overview.doctorsWorking}/${overview.doctorsScheduled}`} hint={tr(`${overview.doctorsAbsent} غائب · ${overview.doctorsFree} متاح`, `${overview.doctorsAbsent} absent · ${overview.doctorsFree} free`)} icon={HeartPulse} tone="emerald" />
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {/* Waiting list */}
            <div className="card-surface rounded-3xl p-6 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-lg font-black text-ink">
                  <Clock3 className="h-5 w-5 text-warning-500" />
                  {tr('قائمة الانتظار', 'Waiting List')}
                </h2>
                <Badge variant="warning">{waiting.length} {tr('موعد', 'pending')}</Badge>
              </div>
              {waiting.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line bg-surface-2/50 px-5 py-10 text-center">
                  <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-success-500" />
                  <p className="font-black text-ink">{tr('لا توجد مواعيد بانتظار التأكيد', 'No pending appointments')}</p>
                  <p className="mt-1 text-sm text-ink-muted">{tr('كل شيء تحت السيطرة لهذا اليوم.', 'Everything is up to date for this day.')}</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {waiting.map((item) => (
                    <div key={item.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line-soft bg-surface-2/60 p-3.5 transition-colors hover:bg-surface-2">
                      <Avatar name={item.patientName} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-black text-ink">{item.patientName}</p>
                        <p className="truncate text-[11px] font-bold text-ink-muted">{tr(`د. ${item.doctorName}`, `Dr. ${item.doctorName}`)} · {item.clinicName}</p>
                      </div>
                      <span className="rounded-xl bg-warning-50 px-3 py-1.5 text-xs font-black text-warning-700 dark:bg-warning-500/10 dark:text-warning-400">
                        {formatTime(item.appointmentDateTime)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Status breakdown */}
            <div className="card-surface rounded-3xl p-6">
              <h2 className="mb-5 flex items-center gap-2 text-lg font-black text-ink">
                <LayoutDashboard className="h-5 w-5 text-primary-500" />
                {tr('توزيع الحجوزات', 'Status Breakdown')}
              </h2>
              <div className="space-y-4">
                {statusBreakdown.map((row) => {
                  const percent = overview.totalAppointments ? (row.value / overview.totalAppointments) * 100 : 0
                  return (
                    <div key={row.label}>
                      <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                        <span className="text-ink-soft">{row.label}</span>
                        <span className="text-ink">{row.value}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                        <div className={`h-full rounded-full transition-all duration-700 ${row.tone}`} style={{ width: `${percent}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
              <div className="mt-6 flex items-center gap-2 rounded-2xl bg-success-50 p-3.5 text-xs font-bold text-success-700 dark:bg-success-500/10 dark:text-success-300">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                {overview.completedCount} {tr('كشف مكتمل اليوم', 'completed visits')}
              </div>
            </div>
          </div>

          {/* Doctors today */}
          <div className="card-surface rounded-3xl p-6">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-black text-ink">
              <Stethoscope className="h-5 w-5 text-primary-500" />
              {tr('أطباء اليوم', "Today's Doctors")}
              <Badge variant="neutral" className="ms-auto">{doctorsToday.length}</Badge>
            </h2>
            {doctorsToday.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-line bg-surface-2/50 px-5 py-8 text-center text-sm font-bold text-ink-muted">
                {tr('لا يوجد أطباء مجدولين لهذا اليوم.', 'No doctors scheduled for this day.')}
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {doctorsToday.map((doctor) => {
                  const status = doctorStatus[doctor.status] ?? { label: doctor.status, variant: 'neutral' as const }
                  return (
                    <div key={doctor.doctorId} className="rounded-2xl border border-line-soft bg-surface-2/50 p-4 transition-all hover:-translate-y-0.5 hover:border-primary-200">
                      <div className="flex items-center gap-3">
                        <Avatar name={doctor.doctorName} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-black text-ink">{tr(`د. ${doctor.doctorName}`, `Dr. ${doctor.doctorName}`)}</p>
                          <p className="truncate text-[11px] font-bold text-ink-muted">{doctor.specializationName}</p>
                        </div>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-[11px] font-bold text-ink-muted">
                        <span>{doctor.startTime ? doctor.startTime.slice(0, 5) : '—'} — {doctor.endTime ? doctor.endTime.slice(0, 5) : '—'}</span>
                        <span className="text-success-600 dark:text-success-400">{doctor.availableCount} {tr('متاح', 'open')}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Quick actions */}
          <section>
            <SectionHeading title={tr('إجراءات سريعة', 'Quick Actions')} description={tr('وصول مباشر إلى مهام الإدارة', 'Jump directly to admin tasks')} action={<Settings2 className="h-5 w-5 text-primary-500" />} />
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { title: tr('إضافة طبيب جديد', 'Add New Doctor'), desc: tr('أنشئ حساب طبيب وحدد تخصصه ورسوم الكشف', 'Create a doctor account with specialization and fee'), to: '/admin/doctors', icon: Stethoscope },
                { title: tr('إضافة تخصص طبي', 'Add Specialization'), desc: tr('وسّع نطاق خدمات العيادة بتخصص جديد', 'Expand clinic departments with a new specialization'), to: '/admin/specializations', icon: Tags },
              ].map((action) => (
                <Link key={action.title} to={action.to} className="group flex items-center gap-4 rounded-3xl border border-line-soft bg-surface p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary-200 hover:shadow-lg hover:shadow-primary-500/10">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 transition-colors group-hover:bg-primary-600 group-hover:text-white dark:bg-primary-500/10 dark:text-primary-300">
                    <action.icon className="h-5 w-5" />
                  </span>
                  <div className="flex-1">
                    <p className="font-black text-ink">{action.title}</p>
                    <p className="text-xs text-ink-muted">{action.desc}</p>
                  </div>
                  <ArrowLeft className="h-4 w-4 text-ink-muted transition-all rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1 group-hover:text-primary-600 ltr:-scale-x-100" />
                </Link>
              ))}
            </div>
          </section>

          <div className="flex items-center gap-3 rounded-3xl bg-success-50 p-4 ring-1 ring-inset ring-success-100 dark:bg-success-500/10 dark:ring-success-500/20">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-success-600 shadow-sm dark:text-success-400">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <p className="flex-1 text-sm font-black text-success-700 dark:text-success-300">
              {tr('النظام محمي — جميع العمليات الحسّاسة تحت المراقبة والتوثيق.', 'System protected — all sensitive operations are monitored and logged.')}
            </p>
            <XCircle className="hidden h-5 w-5 text-success-500/50 sm:block" />
          </div>
        </>
      )}
    </div>
  )
}
