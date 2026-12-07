import { useMutation } from '@tanstack/react-query'
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { login } from '../api/auth'
import { getApiError } from '../api/client'
import { AuthShell } from '../components/layout/AuthShell'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { useAuthStore } from '../stores/auth'

import type { Role } from '../types'

const schema = z.object({
  email: z.string().trim().email('بريد إلكتروني غير صالح'),
  password: z.string().min(6, 'كلمة المرور 6 أحرف على الأقل'),
})

type FormValues = z.infer<typeof schema>

const HOME_BY_ROLE: Record<Role, string> = {
  Admin: '/admin',
  Doctor: '/doctor',
  Patient: '/patient',
}

function resolveDestination(role: Role, from?: string): string {
  if (from && from.startsWith('/') && !from.startsWith('//') && from !== '/login' && from !== '/register') {
    if (from.startsWith(`/${role.toLowerCase()}`)) return from
    if (role === 'Patient' && !from.startsWith('/admin') && !from.startsWith('/doctor')) return from
  }
  return HOME_BY_ROLE[role]
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const setTokens = useAuthStore((s) => s.setTokens)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const from = (location.state as { from?: string } | null)?.from

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const mutation = useMutation({
    mutationFn: login,
    onSuccess: (tokens) => {
      setTokens(tokens)
      const role = useAuthStore.getState().user?.role ?? 'Patient'
      navigate(resolveDestination(role, from), { replace: true })
    },
    onError: (err) => setError(getApiError(err, 'فشل تسجيل الدخول')),
  })

  return (
    <AuthShell
      title="مرحبًا بعودتك"
      subtitle="سجّل دخولك لمتابعة مواعيدك وإدارة حسابك بسهولة."
      footer={
        <>
          ليس لديك حساب؟{' '}
          <Link to="/register" className="font-black text-primary-600 underline-offset-4 transition-colors hover:text-primary-700 hover:underline dark:text-primary-400">
            أنشئ حساب مريض
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit((values) => { setError(null); mutation.mutate(values) })} className="space-y-5" noValidate>
        {error && (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl bg-danger-50 p-3.5 text-sm font-bold text-danger-600 ring-1 ring-danger-100 dark:bg-danger-500/10 dark:text-danger-400 dark:ring-danger-500/20">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <Input
          label="البريد الإلكتروني"
          type="email"
          autoComplete="email"
          icon={<Mail className="h-4 w-4" />}
          error={errors.email?.message}
          placeholder="name@example.com"
          {...register('email')}
        />

        <Input
          label="كلمة المرور"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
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
          placeholder="••••••••"
          {...register('password')}
        />

        <div className="flex items-center gap-2 rounded-xl bg-primary-50/70 px-3.5 py-2.5 text-xs font-bold text-primary-700 dark:bg-primary-500/10 dark:text-primary-300">
          <ShieldCheck className="h-4 w-4" />
          جلسة آمنة — محمية بحدّ 5 محاولات في الدقيقة
        </div>

        <Button type="submit" size="lg" className="w-full" loading={mutation.isPending} icon={<LockKeyhole className="h-4 w-4" />}>
          تسجيل الدخول
          <ArrowLeft className="h-4 w-4" />
        </Button>
      </form>
    </AuthShell>
  )
}
