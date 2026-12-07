import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { SESSION_EXPIRED_EVENT } from '../../api/client'
import { useLanguage } from '../../hooks/useLanguage'
import { tr } from '../../stores/language'
import { cn } from '../../lib/utils'
import { ToastContext, type ToastType } from './use-toast'

interface Toast {
  id: number
  type: ToastType
  message: string
}

const ICONS: Record<ToastType, ReactNode> = {
  success: <CheckCircle2 className="h-5 w-5 text-success-400" />,
  error: <XCircle className="h-5 w-5 text-danger-400" />,
  info: <Info className="h-5 w-5 text-primary-400" />,
}

const RING: Record<ToastType, string> = {
  success: 'ring-success-400/40',
  error: 'ring-danger-400/40',
  info: 'ring-primary-400/40',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const { tr: trHook } = useLanguage()
  const [toasts, setToasts] = useState<Toast[]>([])
  const counter = useRef(0)
  const timers = useRef<Map<number, number>>(new Map())

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id)
    if (timer !== undefined) {
      window.clearTimeout(timer)
      timers.current.delete(id)
    }
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback(
    (message: string, type: ToastType = 'success') => {
      const id = ++counter.current
      setToasts((prev) => {
        const dropped = prev.slice(0, Math.max(0, prev.length - 3))
        for (const item of dropped) {
          const oldTimer = timers.current.get(item.id)
          if (oldTimer !== undefined) {
            window.clearTimeout(oldTimer)
            timers.current.delete(item.id)
          }
        }
        return [...prev.slice(-3), { id, type, message }]
      })
      const timer = window.setTimeout(() => dismiss(id), 4200)
      timers.current.set(id, timer)
    },
    [dismiss],
  )

  useEffect(() => {
    const activeTimers = timers.current
    return () => {
      activeTimers.forEach((timer) => window.clearTimeout(timer))
      activeTimers.clear()
    }
  }, [])

  useEffect(() => {
    const onSessionExpired = () => {
      toast(tr('انتهت جلستك، يُرجى تسجيل الدخول مرة أخرى', 'Your session has expired. Please sign in again.'), 'info')
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, onSessionExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onSessionExpired)
  }, [toast])

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            aria-live="polite"
            className={cn(
              'pointer-events-auto flex w-full max-w-md animate-pop items-center gap-3 rounded-2xl',
              'bg-neutral-900/95 px-4 py-3 text-start text-sm font-medium text-white shadow-2xl',
              'backdrop-blur ring-1',
              RING[t.type],
            )}
          >
            {ICONS[t.type]}
            <span className="flex-1 leading-relaxed">{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label={trHook('إغلاق التنبيه', 'Dismiss notification')}
              className="rounded-lg p-1 text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
