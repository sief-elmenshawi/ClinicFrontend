import { useMutation } from '@tanstack/react-query'
import { format } from 'date-fns'
import { ArrowLeft, CalendarDays, Eye, EyeOff, Lock, Mail, ShieldCheck, TriangleAlert, User } from 'lucide-react'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { login, register } from '../api/auth'
import { getApiError } from '../api/client'
import { AuthShell } from '../components/layout/AuthShell'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { useAuthStore } from '../stores/auth'

const schema = z
  .object({
    fullName: z.string().trim().min(3, 'الاسم 3 أحرف على الأقل'),
    email: z.string().trim().email('بريد إلكتروني غير صالح'),
    password: z.string().min(6, 'كلمة المرور 6 أحرف على الأقل'),
    confirmPassword: z.string(),
    dateOfBirth: z.string().min(1, 'أدخل تاريخ الميلاد'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'كلمتا المرور غير متطابقتين',
    path: ['confirmPassword'],
  })

type FormValues = z.infer<typeof schema>

export function RegisterPage() {
  const navigate = useNavigate()
  const setTokens = useAuthStore((s) => s.setTokens)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const registeredEmailRef = useRef<string | null>(null)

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
      const msg = getApiError(err, 'فشل إنشاء الحساب')
      setError(
        registeredEmailRef.current
          ? `تم إنشاء الحساب بالفعل، لكن تعذّر تسجيل الدخول تلقائيًا (${msg}). أعد المحاولة أو سجّل الدخول.`
          : msg,
      )
    },
  })

  return (
    <AuthShell
      title="أنشئ حسابك"
      subtitle="خطوة واحدة تفصلك عن حجز موعدك مع أفضل الأطباء."
      footer={
        <>
          لديك حساب بالفعل؟{' '}
          <Link to="/login" className="font-black text-primary-600 underline-offset-4 transition-colors hover:text-primary-700 hover:underline dark:text-primary-400">
            سجّل الدخول
          </Link>
        </>
      }
    >
      <form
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

        <Input label="الاسم الكامل" icon={<User className="h-4 w-4" />} error={errors.fullName?.message} placeholder="محمد أحمد" {...registerField('fullName')} />
        <Input label="البريد الإلكتروني" type="email" icon={<Mail className="h-4 w-4" />} error={errors.email?.message} placeholder="name@example.com" {...registerField('email')} />
        <Input label="تاريخ الميلاد" type="date" max={format(new Date(), 'yyyy-MM-dd')} icon={<CalendarDays className="h-4 w-4" />} error={errors.dateOfBirth?.message} {...registerField('dateOfBirth')} />
        <Input
          label="كلمة المرور"
          type={showPassword ? 'text' : 'password'}
          icon={
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-surface-2 hover:text-primary-600"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          error={errors.password?.message}
          placeholder="6 أحرف على الأقل"
          {...registerField('password')}
        />
        <Input label="تأكيد كلمة المرور" type="password" icon={<Lock className="h-4 w-4" />} error={errors.confirmPassword?.message} placeholder="أعد كتابة كلمة المرور" {...registerField('confirmPassword')} />

        <div className="flex items-center gap-2 rounded-xl bg-success-50/70 px-3.5 py-2.5 text-xs font-bold text-success-700 dark:bg-success-500/10 dark:text-success-300">
          <ShieldCheck className="h-4 w-4" />
          بياناتك محفوظة ومحمية — لا نشاركها مع أي جهة.
        </div>

        <Button type="submit" size="lg" className="w-full" loading={mutation.isPending} icon={<ArrowLeft className="h-4 w-4" />}>
          إنشاء الحساب
        </Button>
      </form>
    </AuthShell>
  )
}
