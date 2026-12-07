import { api } from './client'

export interface ClinicDto {
  id: number
  name: string
  specializations: { id: number; name: string }[]
}

export async function getClinics(): Promise<ClinicDto[]> {
  const { data } = await api.get<ClinicDto[]>('/clinics')
  return data
}
