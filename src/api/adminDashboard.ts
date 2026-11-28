import type { AdminDashboardDto } from '../types'
import { api } from './client'

export async function getAdminDashboard(date?: string): Promise<AdminDashboardDto> {
  const { data } = await api.get<AdminDashboardDto>('/AdminDashboard', {
    params: date ? { date } : undefined,
  })
  return data
}
