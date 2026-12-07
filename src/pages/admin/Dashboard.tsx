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
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAdminDashboard } from '../../api/adminDashboard'
import { useToday } from '../../hooks/useToday'
import { Avatar } from '../../components/ui/avatar'
import { Badge, type BadgeProps } from '../../components/ui/badge'
import { DateStrip } from '../../components/ui/DateStrip'
import { SectionHeading } from '../../components/ui/PageHeader'
import { ErrorState } from '../../components/ui/States'
import { StatCard } from '../../components/ui/StatCard'
import { Skeleton } from '../../components/ui/spinner'
import { useAuthStore } from '../../stores/auth'
import { formatArabicDate, formatTime } from '../../lib/date'

const STATUS: Record<string, { label: string; variant: BadgeProps['variant'] }> = {
  Working: { label: 'يعمل', variant: 'primary' },
  Free: { label: 'متاح', variant: 'success' },
  Absent: { label: 'غائب', variant: 'danger' },
  Off: { label: 'إجازة', variant: 'neutral' },
}

export function DashboardPage() {
  const email = useAuthStore((s) => s.user?.email)
  const today = useToday()
  const [selectedDate, setSelectedDate] = useState(() => format(new Date(), 'yyyy-MM-dd'))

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
        { label: 'معلقة', value: overview.pendingCount, tone: 'bg-warning-400' },
        { label: 'مؤكدة', value: overview.confirmedCount, tone: 'bg-primary-500' },
        { label: 'مكتملة', value: overview.completedCount, tone: 'bg-success-500' },
        { label: 'ملغية', value: overview.cancelledCount, tone: 'bg-neutral-400' },
        { label: 'لم يحضر', value: overview.noShowCount, tone: 'bg-danger-500' },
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
              لوحة التحكم
            </span>
            <h1 className="mt-4 text-2xl font-black sm:text-3xl">أهلًا بك، {email?.split('@')[0] ?? 'أدمن'} 👋</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/75">
              نظرة شاملة على حجوزات اليوم وأطباء العيادة، وكل ما تحتاجه لإدارة النظام من مكان واحد.
            </p>
          </div>
          <div className="rounded-2xl bg-white/12 px-5 py-3 text-center backdrop-blur ring-1 ring-white/15">
            <p className="text-[11px] font-bold text-white/70">
              {selectedDate === format(today, 'yyyy-MM-dd') ? 'تاريخ اليوم' : 'التاريخ المحدد'}
            </p>
            <p className="mt-1 flex items-center gap-2 text-sm font-black">
              <CalendarDays className="h-4 w-4" />
              {formatArabicDate(`${selectedDate}T00:00:00`)}
            </p>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionHeading title="نظرة اليوم" description="بيانات مباشرة من لوحة التحكم" />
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
            <StatCard label="حجوزات اليوم" value={overview.totalAppointments} hint="إجمالي المواعيد المسجلة" icon={CalendarCheck2} tone="primary" />
            <StatCard label="بانتظار التأكيد" value={overview.pendingCount} hint="تحتاج متابعة الطبيب" icon={Clock3} tone="amber" />
            <StatCard label="مكتملة" value={overview.completedCount} hint="كشوفات تمت بنجاح" icon={CheckCircle2} tone="emerald" />
            <StatCard label="إيرادات اليوم" value={`${overview.todayRevenue.toLocaleString('ar-EG')} ج`} hint="من الكشوفات المكتملة" icon={Wallet} tone="violet" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="الأطباء" value={overview.doctorsCount} hint="كوادر طبية مسجلة" icon={Stethoscope} tone="sky" to="/admin/doctors" />
            <StatCard label="المرضى" value={overview.patientsCount} hint="حسابات مرضى نشطة" icon={Users} tone="rose" />
            <StatCard label="العيادات" value={overview.clinicsCount} hint="عيادات مسجلة في النظام" icon={Tags} tone="primary" to="/admin/specializations" />
            <StatCard label="أطباء يعملون" value={`${overview.doctorsWorking}/${overview.doctorsScheduled}`} hint={`${overview.doctorsAbsent} غائب · ${overview.doctorsFree} متاح`} icon={HeartPulse} tone="emerald" />
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {/* Waiting list */}
            <div className="card-surface rounded-3xl p-6 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-lg font-black text-ink">
                  <Clock3 className="h-5 w-5 text-warning-500" />
                  قائمة الانتظار
                </h2>
                <Badge variant="warning">{waiting.length} موعد</Badge>
              </div>
              {waiting.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line bg-surface-2/50 px-5 py-10 text-center">
                  <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-success-500" />
                  <p className="font-black text-ink">لا توجد مواعيد بانتظار التأكيد</p>
                  <p className="mt-1 text-sm text-ink-muted">كل شيء تحت السيطرة لهذا اليوم.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {waiting.map((item) => (
                    <div key={item.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line-soft bg-surface-2/60 p-3.5 transition-colors hover:bg-surface-2">
                      <Avatar name={item.patientName} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-black text-ink">{item.patientName}</p>
                        <p className="truncate text-[11px] font-bold text-ink-muted">د. {item.doctorName} · {item.clinicName}</p>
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
                توزيع الحجوزات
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
                {overview.completedCount} كشف مكتمل اليوم
              </div>
            </div>
          </div>

          {/* Doctors today */}
          <div className="card-surface rounded-3xl p-6">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-black text-ink">
              <Stethoscope className="h-5 w-5 text-primary-500" />
              أطباء اليوم
              <Badge variant="neutral" className="ms-auto">{doctorsToday.length}</Badge>
            </h2>
            {doctorsToday.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-line bg-surface-2/50 px-5 py-8 text-center text-sm font-bold text-ink-muted">
                لا يوجد أطباء مجدولين لهذا اليوم.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {doctorsToday.map((doctor) => {
                  const status = STATUS[doctor.status] ?? { label: doctor.status, variant: 'neutral' as const }
                  return (
                    <div key={doctor.doctorId} className="rounded-2xl border border-line-soft bg-surface-2/50 p-4 transition-all hover:-translate-y-0.5 hover:border-primary-200">
                      <div className="flex items-center gap-3">
                        <Avatar name={doctor.doctorName} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-black text-ink">د. {doctor.doctorName}</p>
                          <p className="truncate text-[11px] font-bold text-ink-muted">{doctor.specializationName}</p>
                        </div>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-[11px] font-bold text-ink-muted">
                        <span>{doctor.startTime ? doctor.startTime.slice(0, 5) : '—'} — {doctor.endTime ? doctor.endTime.slice(0, 5) : '—'}</span>
                        <span className="text-success-600 dark:text-success-400">{doctor.availableCount} متاح</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Quick actions */}
          <section>
            <SectionHeading title="إجراءات سريعة" description="وصول مباشر إلى مهام الإدارة" action={<Settings2 className="h-5 w-5 text-primary-500" />} />
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { title: 'إضافة طبيب جديد', desc: 'أنشئ حساب طبيب وحدد تخصصه ورسوم الكشف', to: '/admin/doctors', icon: Stethoscope },
                { title: 'إضافة تخصص طبي', desc: 'وسّع نطاق خدمات العيادة بتخصص جديد', to: '/admin/specializations', icon: Tags },
              ].map((action) => (
                <Link key={action.title} to={action.to} className="group flex items-center gap-4 rounded-3xl border border-line-soft bg-surface p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary-200 hover:shadow-lg hover:shadow-primary-500/10">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 transition-colors group-hover:bg-primary-600 group-hover:text-white dark:bg-primary-500/10 dark:text-primary-300">
                    <action.icon className="h-5 w-5" />
                  </span>
                  <div className="flex-1">
                    <p className="font-black text-ink">{action.title}</p>
                    <p className="text-xs text-ink-muted">{action.desc}</p>
                  </div>
                  <ArrowLeft className="h-4 w-4 text-ink-muted transition-all group-hover:-translate-x-1 group-hover:text-primary-600" />
                </Link>
              ))}
            </div>
          </section>

          <div className="flex items-center gap-3 rounded-3xl bg-success-50 p-4 ring-1 ring-inset ring-success-100 dark:bg-success-500/10 dark:ring-success-500/20">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-success-600 shadow-sm dark:text-success-400">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <p className="flex-1 text-sm font-black text-success-700 dark:text-success-300">
              النظام محمي — جميع العمليات الحسّاسة تحت المراقبة والتوثيق.
            </p>
            <XCircle className="hidden h-5 w-5 text-success-500/50 sm:block" />
          </div>
        </>
      )}
    </div>
  )
}
