import type { NotificationsResultDto } from '../types'
import { api } from './client'

export async function getNotifications(): Promise<NotificationsResultDto> {
  const { data } = await api.get<NotificationsResultDto>('/notifications')
  return data
}

export async function markNotificationsRead(): Promise<void> {
  await api.put('/notifications/read-all')
}
