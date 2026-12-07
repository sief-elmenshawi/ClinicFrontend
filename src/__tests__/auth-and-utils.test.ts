import { describe, expect, it } from 'vitest'
import { formatArabicDate, formatDateWithTime, formatShortDate, formatTime } from '../lib/date'
import { queryClient } from '../lib/queryClient'
import { decodeUser, useAuthStore } from '../stores/auth'

function makeJwt(payload: Record<string, unknown>): string {
  const encode = (obj: Record<string, unknown>) =>
    btoa(JSON.stringify(obj))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.sig`
}

describe('auth store & JWT decoding', () => {
  it('decodes ASP.NET Core long claim URIs and short claims', () => {
    const msToken = makeJwt({
      'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': 'Admin',
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier': '42',
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress': 'admin@clinic.com',
    })
    expect(decodeUser(msToken)).toEqual({
      id: '42',
      email: 'admin@clinic.com',
      role: 'Admin',
    })

    const shortToken = makeJwt({
      role: ['Doctor'],
      sub: '7',
      email: 'doc@clinic.com',
    })
    expect(decodeUser(shortToken)).toEqual({
      id: '7',
      email: 'doc@clinic.com',
      role: 'Doctor',
    })
  })

  it('returns null on malformed JWT and clears store on invalid setTokens', () => {
    expect(decodeUser('not-a-jwt')).toBeNull()
    useAuthStore.getState().setTokens({ accessToken: 'bad', refreshToken: 'r' })
    expect(useAuthStore.getState().accessToken).toBeNull()
    expect(useAuthStore.getState().user).toBeNull()
  })

  it('clears React Query cache when logging out', () => {
    const token = makeJwt({ role: 'Patient', sub: '1', email: 'p@clinic.com' })
    useAuthStore.getState().setTokens({ accessToken: token, refreshToken: 'r' })
    queryClient.setQueryData(['patients', 'me'], { id: 1, fullName: 'Patient One' })

    expect(queryClient.getQueryData(['patients', 'me'])).toBeDefined()
    useAuthStore.getState().logout()
    expect(queryClient.getQueryData(['patients', 'me'])).toBeUndefined()
    expect(useAuthStore.getState().accessToken).toBeNull()
  })
})

describe('safe date formatting', () => {
  it('returns fallback dash on invalid dates instead of throwing', () => {
    expect(formatTime('not-a-date')).toBe('—')
    expect(formatShortDate('')).toBe('—')
    expect(formatArabicDate('invalid')).toBe('—')
    expect(formatDateWithTime('09:00:00')).toBe('—')
  })

  it('formats valid ISO date strings', () => {
    expect(formatTime('2026-12-08T14:30:00')).toBe('14:30')
    expect(formatShortDate('2026-12-08T14:30:00')).toBe('8/12/2026')
  })
})
