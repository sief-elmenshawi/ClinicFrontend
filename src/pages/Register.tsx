import { useMutation } from '@tanstack/react-query'
import { format } from 'date-fns'
import { ArrowLeft, CalendarDays, Eye, EyeOff, Mail, ShieldCheck, TriangleAlert, User } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { login, register } from '../api/auth'
import { getApiError } from '../api/client'
import { AuthShell } from '../components/layout/AuthShell'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { useLanguage } from '../hooks/useLanguage'
import { usePageTitle } from '../hooks/usePageTitle'
import { useAuthStore } from '../stores/auth'

export function RegisterPage() {
  const { tr } = useLanguage()
  usePageTitle(tr('إنشاء حساب', 'Create Account'))

  const navigate = useNavigate()
  const setTokens = useAuthStore((s) => s.setTokens)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const registeredEmailRef = useRef<string | null>(null)

  const schema = useMemo(
    () =>
      z
        .object({
          fullName: z.string().trim().min(3, tr('الاسم 3 أحرف على الأقل', 'Full name must be at least 3 characters')),
          email: z.string().trim().email(tr('بريد إلكتروني غير صالح', 'Invalid email address')),
          password: z.string().min(6, tr('كلمة المرور 6 أحرف على الأقل', 'Password must be at least 6 characters')),
          confirmPassword: z.string(),
          dateOfBirth: z.string().min(1, tr('أدخل تاريخ الميلاد', 'Please enter your date of birth')),
        })
        .refine((data) => data.password === data.confirmPassword, {
          message: tr('كلمتا المرور غير متطابقتين', 'Passwords do not match'),
          path: ['confirmPassword'],
        }),
    [tr],
  )

  type FormValues = z.infer<typeof schema>

  const {
    register: registerField,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const mutation = useMutation({
    mutationFn: async (values: FormValues) => {
      if (registeredEmailRef.current !== values.email) {
        await register({
          fullName: values.fullName,
          email: values.email,
          password: values.password,
          // Keep the date in local calendar time, not shifted to UTC.
          dateOfBirth: `${values.dateOfBirth}T00:00:00`,
        })
        registeredEmailRef.current = values.email
      }
      const tokens = await login({ email: values.email, password: values.password })
      setTokens(tokens)
    },
    onSuccess: () => navigate('/patient', { replace: true }),
    onError: (err) => {
      const msg = getApiError(err, tr('فشل إنشاء الحساب', 'Registration failed'))
      setError(
        registeredEmailRef.current
          ? tr(
              `تم إنشاء الحساب بالفعل، لكن تعذّر تسجيل الدخول تلقائيًا (${msg}). أعد المحاولة أو سجّل الدخول.`,
              `Your account was created, but automatic sign-in failed (${msg}). Try again or sign in manually.`,
            )
          : msg,
      )
    },
  })

  return (
    <AuthShell
      title={tr('أنشئ حسابك', 'Create your account')}
      subtitle={tr('خطوة واحدة تفصلك عن حجز موعدك مع أفضل الأطباء.', 'One step away from booking with top doctors.')}
      footer={
        <>
          {tr('لديك حساب بالفعل؟', 'Already have an account?')}{' '}
          <Link to="/login" className="font-black text-primary-600 underline-offset-4 transition-colors hover:text-primary-700 hover:underline dark:text-primary-400">
            {tr('سجّل الدخول', 'Sign In')}
          </Link>
        </>
      }
    >
      <form
        onChange={() => { if (error) setError(null) }}
        onSubmit={handleSubmit((values) => { setError(null); mutation.mutate(values) })}
        className="space-y-4"
        noValidate
      >
        {error && (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl bg-danger-50 p-3.5 text-sm font-bold text-danger-600 ring-1 ring-danger-100 dark:bg-danger-500/10 dark:text-danger-400 dark:ring-danger-500/20">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <Input label={tr('الاسم الكامل', 'Full Name')} icon={<User className="h-4 w-4" />} error={errors.fullName?.message} placeholder={tr('محمد أحمد', 'John Doe')} {...registerField('fullName')} />
        <Input label={tr('البريد الإلكتروني', 'Email Address')} type="email" icon={<Mail className="h-4 w-4" />} error={errors.email?.message} placeholder="name@example.com" {...registerField('email')} />
        <Input label={tr('تاريخ الميلاد', 'Date of Birth')} type="date" max={format(new Date(), 'yyyy-MM-dd')} icon={<CalendarDays className="h-4 w-4" />} error={errors.dateOfBirth?.message} {...registerField('dateOfBirth')} />
        <Input
          label={tr('كلمة المرور', 'Password')}
          type={showPassword ? 'text' : 'password'}
          icon={
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? tr('إخفاء كلمة المرور', 'Hide password') : tr('إظهار كلمة المرور', 'Show password')}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-surface-2 hover:text-primary-600"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          error={errors.password?.message}
          placeholder={tr('6 أحرف على الأقل', 'At least 6 characters')}
          {...registerField('password')}
        />
        <Input
          label={tr('تأكيد كلمة المرور', 'Confirm Password')}
          type={showConfirmPassword ? 'text' : 'password'}
          icon={
            <button
              type="button"
              onClick={() => setShowConfirmPassword((value) => !value)}
              aria-label={showConfirmPassword ? tr('إخفاء تأكيد كلمة المرور', 'Hide confirm password') : tr('إظهار تأكيد كلمة المرور', 'Show confirm password')}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-surface-2 hover:text-primary-600"
            >
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          error={errors.confirmPassword?.message}
          placeholder={tr('أعد كتابة كلمة المرور', 'Re-enter your password')}
          {...registerField('confirmPassword')}
        />

        <div className="flex items-center gap-2 rounded-xl bg-success-50/70 px-3.5 py-2.5 text-xs font-bold text-success-700 dark:bg-success-500/10 dark:text-success-300">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          {tr('بياناتك محفوظة ومحمية — لا نشاركها مع أي جهة.', 'Your data is safely stored and never shared.')}
        </div>

        <Button type="submit" size="lg" className="w-full" loading={mutation.isPending} icon={<ArrowLeft className="h-4 w-4 ltr:-scale-x-100" />}>
          {tr('إنشاء الحساب', 'Create Account')}
        </Button>
      </form>
    </AuthShell>
  )
}
