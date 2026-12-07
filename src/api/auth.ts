import type {
  AuthResultDto,
  LoginCommand,
  RegisterCommand,
} from '../types'
import { api } from './client'

export async function login(command: LoginCommand): Promise<AuthResultDto> {
  const { data } = await api.post<AuthResultDto>('/auth/login', command)
  return data
}

export async function register(command: RegisterCommand): Promise<number> {
  const { data } = await api.post<{ patientId: number }>('/auth/register', command)
  return data.patientId
}
