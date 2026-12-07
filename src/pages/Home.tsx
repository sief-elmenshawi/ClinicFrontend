import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowUpLeft,
  BadgeCheck,
  CalendarCheck2,
  CheckCircle2,
  Clock3,
  HeartPulse,
  MapPin,
  MousePointerClick,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { getClinics } from '../api/clinics'
import { getAllSpecializations } from '../api/specializations'
import { Button } from '../components/ui/button'
import { ErrorState } from '../components/ui/States'
import { SectionHeading } from '../components/ui/PageHeader'
import { SearchField } from '../components/ui/SearchField'
import { Skeleton } from '../components/ui/spinner'
import { useLanguage } from '../hooks/useLanguage'
import { usePageTitle } from '../hooks/usePageTitle'
import { useAuthStore } from '../stores/auth'

const SPEC_ICONS = [Stethoscope, HeartPulse, ShieldCheck, Users, CalendarCheck2, Clock3, Star, BadgeCheck]
const SPEC_GRADIENTS = [
  'from-primary-500 to-primary-700',
  'from-emerald-500 to-teal-600',
  'from-sky-500 to-indigo-600',
  'from-violet-500 to-purple-600',
  'from-rose-400 to-pink-600',
  'from-amber-500 to-orange-600',
  'from-cyan-500 to-blue-600',
  'from-fuchsia-500 to-purple-600',
]

export function HomePage() {
  const { lang, tr } = useLanguage()
  usePageTitle(tr('الرئيسية', 'Home'))
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const [query, setQuery] = useState('')

  const specsQuery = useQuery({ queryKey: ['specializations', 'all'], queryFn: getAllSpecializations })
  const clinicsQuery = useQuery({ queryKey: ['clinics'], queryFn: getClinics, retry: 0 })

  const specializations = specsQuery.data ?? []
  const term = query.trim()
  const filtered = term
    ? specializations.filter((spec) => spec.name.includes(term) || spec.name.toLowerCase().includes(term.toLowerCase()))
    : specializations

  const dashboardPath = user?.role === 'Admin' ? '/admin' : user?.role === 'Doctor' ? '/doctor' : '/patient'

  const features = [
    { icon: Stethoscope, title: tr('أطباء متخصصون', 'Specialist Doctors'), text: tr('اختر من مجموعة واسعة من التخصصات', 'Choose from a wide range of specializations'), tone: 'text-primary-600' },
    { icon: Clock3, title: tr('حجز سريع', 'Fast Booking'), text: tr('مواعيد واضحة ومتاحة في دقائق', 'Clear available slots in just minutes'), tone: 'text-emerald-600' },
    { icon: ShieldCheck, title: tr('آمن وموثوق', 'Safe & Reliable'), text: tr('جلسات محمية وتحديث تلقائي للدخول', 'Protected sessions with automatic refresh'), tone: 'text-violet-600' },
    { icon: Star, title: tr('تقييمات حقيقية', 'Verified Reviews'), text: tr('تجارب المرضى تساعدك على الاختيار', 'Patient feedback helps you decide'), tone: 'text-amber-600' },
  ]

  const steps = [
    { icon: Search, title: tr('اختر التخصص', 'Pick a Specialization'), text: tr('تصفّح التخصصات واختر ما يناسب حالتك', 'Browse medical specializations suited to your needs') },
    { icon: CalendarCheck2, title: tr('حدد الموعد', 'Select a Time Slot'), text: tr('اختر الطبيب والوقت المتاح المناسب لك', 'Choose your doctor and available appointment time') },
    { icon: BadgeCheck, title: tr('انتهى الأمر', 'All Set'), text: tr('يصلك تأكيد الحجز وتابع موعدك من لوحتك', 'Get confirmation and track your visit from your portal') },
  ]

  const previewSlots = lang === 'ar' ? ['٠٩:٠٠', '١٠:٣٠', '١١:٠٠'] : ['09:00', '10:30', '11:00']

  return (
    <div className="space-y-16 lg:space-y-20">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[2rem] px-6 py-12 text-white shadow-2xl shadow-primary-900/20 sm:px-10 lg:px-14 lg:py-16">
        <div className="mesh absolute inset-0" />
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-10" />
        <span className="pointer-events-none absolute -top-24 -start-24 h-80 w-80 rounded-full bg-white/10 blur-3xl animate-float" />
        <span className="pointer-events-none absolute -bottom-32 -end-24 h-96 w-96 rounded-full bg-primary-300/20 blur-3xl animate-float-delayed" />

        <div className="relative grid items-center gap-10 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="animate-fade-in-up">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold backdrop-blur ring-1 ring-white/15">
              <Sparkles className="h-3.5 w-3.5" />
              {tr('منصة حجز مواعيد العيادات', 'Clinic Appointment Platform')}
            </span>

            <h1 className="mt-6 text-[2rem] font-black leading-[1.4] sm:text-4xl lg:text-[2.85rem]">
              {tr('صحتك مهمة،', 'Your health matters,')}
              <br />
              {tr('واحجز موعدك مع', 'book your visit with')}
              <span className="relative mx-2 inline-block text-teal-200">
                {tr('أفضل الأطباء', 'top doctors')}
                <svg className="absolute -bottom-2 w-full text-teal-300/60" height="8" viewBox="0 0 200 8" fill="none" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M2 6C50 1 150 1 198 6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </span>
              {tr('في دقيقة.', 'in a minute.')}
            </h1>

            <p className="mt-5 max-w-lg text-sm leading-relaxed text-white/75 sm:text-base">
              {tr(
                'تصفّح التخصصات، اختر طبيبك، وحدّد الوقت الذي يناسبك — تجربة كاملة بضغطة زر ومن أي جهاز.',
                'Browse specializations, pick your doctor, and choose a time that works for you — seamless booking from any device.',
              )}
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              {!user ? (
                <>
                  <Button size="lg" onClick={() => navigate('/register')} className="border-0 bg-white text-primary-800 hover:bg-white/90">
                    {tr('أنشئ حسابك مجانًا', 'Create Free Account')}
                    <ArrowLeft className="h-4 w-4 ltr:-scale-x-100" />
                  </Button>
                  <Button size="lg" variant="outline" onClick={() => navigate('/login')} className="border-white/30 bg-white/5 text-white hover:bg-white/15">
                    {tr('تسجيل الدخول', 'Sign In')}
                  </Button>
                </>
              ) : (
                <Button size="lg" onClick={() => navigate(dashboardPath)} className="border-0 bg-white text-primary-800 hover:bg-white/90">
                  {tr('اذهب إلى لوحتي', 'Go to Dashboard')}
                  <ArrowLeft className="h-4 w-4 ltr:-scale-x-100" />
                </Button>
              )}
            </div>

            <div className="mt-9 grid max-w-lg grid-cols-3 gap-2.5 sm:gap-3">
              {[
                { value: specsQuery.isPending ? '—' : `${specializations.length}+`, label: tr('تخصص طبي', 'Specializations') },
                { value: clinicsQuery.isPending || clinicsQuery.isError ? '—' : `${clinicsQuery.data?.length ?? 0}`, label: tr('عيادة مسجّلة', 'Registered Clinics') },
                { value: '24/7', label: tr('حجز أونلاين', 'Online Booking') },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl bg-white/10 px-3 py-3 text-center backdrop-blur-sm ring-1 ring-white/10">
                  <p className="text-lg font-black sm:text-xl">{stat.value}</p>
                  <p className="mt-0.5 text-[10px] font-bold text-white/70 sm:text-[11px]">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Illustration: live booking preview */}
          <div className="relative mx-auto w-full max-w-sm animate-scale-in">
            <div className="absolute -inset-4 rounded-[2.5rem] bg-white/10 blur-2xl" />
            <div className="relative rounded-[2rem] border border-white/20 bg-white/12 p-5 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-black">
                  <CalendarCheck2 className="h-4 w-4 text-teal-200" />
                  {tr('حجز سريع', 'Quick Booking')}
                </div>
                <span className="flex items-center gap-1.5 rounded-full bg-success-400/20 px-2.5 py-1 text-[10px] font-bold text-emerald-100">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 animate-pulse-soft" />
                  {tr('متاح الآن', 'Available Now')}
                </span>
              </div>

              <div className="mt-5 flex items-center gap-3 rounded-2xl bg-white/15 p-4 ring-1 ring-white/10">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20">
                  <Stethoscope className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-black">{tr('اختر الطبيب المناسب', 'Choose the right doctor')}</p>
                  <p className="mt-0.5 text-xs text-white/65">{tr('تخصصات متعددة في مكان واحد', 'Multiple specialties in one place')}</p>
                </div>
              </div>

              <p className="mt-5 mb-2 text-[11px] font-bold text-white/65">{tr('مواعيد متاحة اليوم', 'Available slots today')}</p>
              <div className="grid grid-cols-3 gap-2">
                {previewSlots.map((time) => (
                  <span key={time} className="rounded-xl bg-white/15 py-2.5 text-center text-xs font-bold ring-1 ring-white/10">{time}</span>
                ))}
              </div>

              <div className="mt-5 flex items-center gap-2 rounded-2xl bg-white/10 px-3.5 py-3 text-xs font-bold">
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                {tr('تأكيد فوري ومتابعة من لوحتك', 'Instant confirmation & tracking')}
              </div>
            </div>

            <div className="absolute -bottom-7 -start-6 hidden animate-float items-center gap-2.5 rounded-2xl bg-surface px-4 py-3 text-ink shadow-xl ring-1 ring-line sm:flex">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-warning-50 text-warning-600 dark:bg-warning-500/15">
                <Star className="h-4 w-4 fill-warning-500" />
              </span>
              <div>
                <p className="text-xs font-black">{tr('تقييمات المرضى', 'Patient Ratings')}</p>
                <p className="text-[10px] text-ink-muted">{tr('آراء تساعدك تختار', 'Reviews to guide you')}</p>
              </div>
            </div>

            <div className="absolute -top-7 -end-5 hidden animate-float-delayed items-center gap-2.5 rounded-2xl bg-surface px-4 py-3 text-ink shadow-xl ring-1 ring-line sm:flex">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-500/15">
                <MapPin className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-black">{tr('عياداتك القريبة', 'Nearby Clinics')}</p>
                <p className="text-[10px] text-ink-muted">{tr('اختر ما يناسبك', 'Pick what fits best')}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why us */}
      <section>
        <SectionHeading title={tr('ليش تختار عيادة؟', 'Why choose Clinic?')} description={tr('كل اللي تحتاجه لتجربة حجز مريحة في مكان واحد', 'Everything you need for a smooth booking experience')} />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {features.map((feature) => (
            <div key={feature.title} className="group rounded-3xl border border-line-soft bg-surface p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary-200 hover:shadow-lg hover:shadow-primary-500/10">
              <span className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-2 transition-transform duration-300 group-hover:scale-110 ${feature.tone}`}>
                <feature.icon className="h-5 w-5" />
              </span>
              <p className="mt-4 text-sm font-black text-ink">{feature.title}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-muted sm:text-xs">{feature.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-24">
        <SectionHeading title={tr('ثلاث خطوات وبس', 'Just three steps')} description={tr('من البحث حتى تأكيد موعدك', 'From search to confirmation')} />
        <div className="grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <div key={step.title} className="relative overflow-hidden rounded-3xl border border-line-soft bg-surface p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
              <span className="absolute -top-6 -end-4 text-7xl font-black text-primary-500/5 dark:text-primary-400/10">0{index + 1}</span>
              <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-lg shadow-primary-500/25">
                <step.icon className="h-5 w-5" />
              </span>
              <p className="relative mt-4 text-base font-black text-ink">{step.title}</p>
              <p className="relative mt-1 text-sm leading-relaxed text-ink-muted">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Specializations */}
      <section id="specializations" className="scroll-mt-24">
        <SectionHeading
          title={tr('التخصصات المتاحة', 'Available Specializations')}
          description={tr('اختر التخصص المناسب لحالتك وابدأ من هناك', 'Pick the right specialization for your needs')}
          action={
            <span className="rounded-full bg-primary-50 px-3.5 py-1.5 text-xs font-black text-primary-700 dark:bg-primary-500/10 dark:text-primary-300">
              {specializations.length} {tr('تخصص', 'specialties')}
            </span>
          }
        />

        <SearchField
          value={query}
          onChange={setQuery}
          label={tr('ابحث عن تخصص', 'Search specializations')}
          placeholder={tr('ابحث عن تخصص... (مثال: قلب، عظام)', 'Search specialization... (e.g. Cardiology)')}
          className="mb-5 max-w-sm"
        />

        {specsQuery.isPending ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex items-center gap-3 rounded-3xl border border-line-soft bg-surface p-5">
                <Skeleton className="h-12 w-12 rounded-2xl" />
                <div className="flex-1 space-y-2"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-1/3" /></div>
              </div>
            ))}
          </div>
        ) : specsQuery.error ? (
          <ErrorState error={specsQuery.error} onRetry={() => void specsQuery.refetch()} />
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line bg-surface/60 p-12 text-center">
            <MousePointerClick className="mx-auto mb-3 h-8 w-8 text-ink-muted" />
            <p className="font-black text-ink">{query ? tr('لا يوجد تخصص بهذا الاسم', 'No matching specialization') : tr('لا توجد تخصصات متاحة حاليًا', 'No specializations available')}</p>
            <p className="mt-1 text-sm text-ink-muted">{query ? tr('جرّب كلمة بحث أخرى.', 'Try another search term.') : tr('يُرجى المحاولة لاحقًا.', 'Please check back later.')}</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((spec, index) => {
              const Icon = SPEC_ICONS[index % SPEC_ICONS.length]
              const gradient = SPEC_GRADIENTS[index % SPEC_GRADIENTS.length]
              return (
                <Link key={spec.id} to={`/specializations/${spec.id}`} className="group relative overflow-hidden rounded-3xl border border-line-soft bg-surface p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary-200 hover:shadow-xl hover:shadow-primary-500/10">
                  <span className="pointer-events-none absolute -end-10 -top-10 h-32 w-32 rounded-full bg-primary-100/40 blur-2xl transition-all duration-300 group-hover:bg-primary-200/60 dark:bg-primary-500/10" />
                  <div className="relative flex items-center gap-4">
                    <span className={`flex h-[3.25rem] w-[3.25rem] shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 ${gradient}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-black text-ink transition-colors group-hover:text-primary-700 dark:group-hover:text-primary-300">{spec.name}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] font-bold text-ink-muted">
                        <Users className="h-3 w-3" />
                        {tr('استعرض أطباء التخصص', 'Browse doctors')}
                      </p>
                    </div>
                    <ArrowUpLeft className="h-4 w-4 shrink-0 text-ink-muted transition-all duration-300 rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-primary-600 ltr:-scale-x-100" />
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* CTA */}
      {!user && (
        <section className="relative overflow-hidden rounded-[2rem] border border-primary-100 bg-gradient-to-bl from-primary-50 via-surface to-primary-50 px-6 py-12 text-center dark:border-primary-500/20 dark:from-primary-500/10 dark:via-surface dark:to-primary-500/5">
          <span className="pointer-events-none absolute -top-20 -start-16 h-56 w-56 rounded-full bg-primary-200/30 blur-3xl dark:bg-primary-500/10" />
          <div className="relative">
            <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-lg shadow-primary-500/25">
              <HeartPulse className="h-7 w-7" />
            </span>
            <h2 className="text-2xl font-black text-ink">{tr('جاهز تبدأ؟', 'Ready to get started?')}</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">{tr('أنشئ حسابك كمريض وابدأ بحجز موعدك خلال دقائق.', 'Create a patient account and book your appointment in minutes.')}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button size="lg" onClick={() => navigate('/register')}>{tr('إنشاء حساب مجاني', 'Create Free Account')}</Button>
              <Button size="lg" variant="outline" onClick={() => navigate('/login')}>{tr('تسجيل الدخول', 'Sign In')}</Button>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
