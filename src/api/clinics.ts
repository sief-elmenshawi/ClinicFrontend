import type { DoctorDayStatusDto } from '../types'
import { api } from './client'

export interface ClinicDto {
  id: number
  name: string
  specializations: { id: number; name: string }[]
}

export interface ClinicDayDto {
  clinicId: number
  clinicName: string
  doctors: DoctorDayStatusDto[]
}

export async function getClinics(): Promise<ClinicDto[]> {
  const { data } = await api.get<ClinicDto[]>('/clinics')
  return data
}

export async function getClinicsDay(date?: string): Promise<ClinicDayDto[]> {
  const { data } = await api.get<ClinicDayDto[]>('/clinics/day', {
    params: date ? { date } : undefined,
  })
  return data
}
