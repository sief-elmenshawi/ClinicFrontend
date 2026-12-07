import type { CreateSpecializationCommand, PagedResult, SpecializationDto } from '../types'
import { api } from './client'

export async function getSpecializations(pageNumber = 1, pageSize = 20): Promise<PagedResult<SpecializationDto>> {
  const { data } = await api.get<PagedResult<SpecializationDto>>('/specializations', {
    params: { pageNumber, pageSize },
  })
  return data
}

export async function getAllSpecializations(): Promise<SpecializationDto[]> {
  const first = await getSpecializations(1, 100)
  if (first.totalPages <= 1) return first.items

  const restPages = Array.from({ length: first.totalPages - 1 }, (_, index) =>
    getSpecializations(index + 2, 100),
  )
  const rest = await Promise.all(restPages)
  return [first, ...rest].flatMap((page) => page.items)
}

export async function createSpecialization(command: CreateSpecializationCommand): Promise<number> {
  const { data } = await api.post<number>('/specializations', command)
  return data
}
