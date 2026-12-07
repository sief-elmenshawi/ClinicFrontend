import type { CurrentPatientDto } from '../types'
import { api } from './client'

export async function getCurrentPatient(): Promise<CurrentPatientDto> {
  const { data } = await api.get<CurrentPatientDto>('/patients/me')
  return data
}
