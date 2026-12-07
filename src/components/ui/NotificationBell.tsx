import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, BellRing, CheckCheck, Inbox } from 'lucide-react'
import { useState } from 'react'
import { getApiError } from '../../api/client'
import { getNotifications, markNotificationsRead } from '../../api/notifications'
import { useLanguage } from '../../hooks/useLanguage'
import { formatDateWithTime } from '../../lib/date'
import type { NotificationsResultDto } from '../../types'
import { Button } from './button'
import { Modal } from './Modal'
import { useToast } from './use-toast'

export function NotificationBell() {
  const { lang, tr } = useLanguage()
  const [open, setOpen] = useState(false)
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const notificationsQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: getNotifications,
    refetchInterval: 60_000,
  })

  const markAll = useMutation({
    mutationFn: markNotificationsRead,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['notifications'] })
      const previous = queryClient.getQueryData<NotificationsResultDto>(['notifications'])
      if (previous) {
        queryClient.setQueryData<NotificationsResultDto>(['notifications'], {
          unreadCount: 0,
          items: previous.items.map((item) => ({ ...item, isRead: true })),
        })
      }
      return { previous }
    },
    onError: (error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['notifications'], context.previous)
      }
      toast(getApiError(error, tr('فشل تعليم الإشعارات كمقروءة', 'Failed to mark notifications as read')), 'error')
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  const unread = notificationsQuery.data?.unreadCount ?? 0
  const items = notificationsQuery.data?.items ?? []

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={
          unread
            ? tr(`الإشعارات، ${unread} غير مقروءة`, `Notifications, ${unread} unread`)
            : tr('الإشعارات', 'Notifications')
        }
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink-soft shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary-300 hover:text-primary-600"
      >
        {unread > 0 ? <BellRing className="h-[18px] w-[18px]" /> : <Bell className="h-[18px] w-[18px]" />}
        {unread > 0 && (
          <span className="absolute -top-1.5 -end-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger-500 px-1 text-[10px] font-black text-white ring-2 ring-canvas">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={tr('الإشعارات', 'Notifications')}
        description={
          unread > 0
            ? tr(`${unread} إشعار غير مقروء`, `${unread} unread notification${unread === 1 ? '' : 's'}`)
            : tr('لا توجد إشعارات جديدة', 'No new notifications')
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>{tr('إغلاق', 'Close')}</Button>
            <Button
              variant="soft"
              disabled={unread === 0 || markAll.isPending}
              loading={markAll.isPending}
              onClick={() => markAll.mutate()}
              icon={<CheckCheck className="h-4 w-4" />}
            >
              {tr('تعليم الكل كمقروء', 'Mark all as read')}
            </Button>
          </>
        }
      >
        {notificationsQuery.isPending ? (
          <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-surface-2" />)}</div>
        ) : notificationsQuery.error ? (
          <p className="rounded-xl bg-danger-50 p-4 text-sm font-bold text-danger-600 dark:bg-danger-500/10 dark:text-danger-400">
            {getApiError(notificationsQuery.error)}
          </p>
        ) : items.length === 0 ? (
          <div className="py-10 text-center">
            <Inbox className="mx-auto mb-2 h-8 w-8 text-ink-muted" />
            <p className="font-black text-ink">{tr('لا توجد إشعارات بعد', 'No notifications yet')}</p>
            <p className="mt-1 text-sm text-ink-muted">{tr('ستظهر هنا تحديثات حجوزاتك.', 'Appointment updates will appear here.')}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {items.map((item) => (
              <div key={item.id} className={`rounded-2xl border p-3.5 ${item.isRead ? 'border-line-soft bg-surface-2/50' : 'border-primary-200 bg-primary-50/60 dark:border-primary-500/20 dark:bg-primary-500/10'}`}>
                <p className="text-sm font-bold leading-relaxed text-ink">{item.message}</p>
                <p className="mt-1 text-[11px] font-bold text-ink-muted">{formatDateWithTime(item.createdAt, lang)}</p>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </>
  )
}
