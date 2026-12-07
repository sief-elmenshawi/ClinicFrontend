import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { queryClient } from '../lib/queryClient'
import type { AppUser, AuthResultDto, Role } from '../types'

const VALID_ROLES = new Set<Role>(['Admin', 'Doctor', 'Patient'])

interface AuthState {
  accessToken: string | null
  refreshToken: string | null
  user: AppUser | null
  setTokens: (tokens: AuthResultDto) => void
  setUser: (user: AppUser) => void
  setAccessToken: (token: string) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      setTokens: (tokens) => {
        const user = decodeUser(tokens.accessToken)
        if (!user) {
          set({ accessToken: null, refreshToken: null, user: null })
          return
        }
        set({
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          user,
        })
      },
      setUser: (user) => set({ user }),
      setAccessToken: (token) => {
        const user = decodeUser(token)
        if (!user) {
          set({ accessToken: null, refreshToken: null, user: null })
          return
        }
        set({ accessToken: token, user })
      },
      logout: () => {
        queryClient.clear()
        set({ accessToken: null, refreshToken: null, user: null })
      },
    }),
    {
      name: 'clinic.auth',
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state?.accessToken) return
        const decoded = decodeUser(state.accessToken)
        if (!decoded || (isJwtExpired(state.accessToken) && !state.refreshToken)) {
          state.logout()
          return
        }
        if (!state.user) {
          state.setUser(decoded)
        }
      },
    },
  ),
)

function parseJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const payload = token.split('.')[1]
    if (!payload) return null
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const decoded: unknown = JSON.parse(
      decodeURIComponent(
        Array.prototype.map
          .call(atob(base64), (c: string) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
          .join(''),
      ),
    )
    if (!decoded || typeof decoded !== 'object') return null
    return decoded as Record<string, unknown>
  } catch {
    return null
  }
}

export function isJwtExpired(token: string): boolean {
  const decoded = parseJwtPayload(token)
  if (!decoded) return true
  return typeof decoded.exp === 'number' && decoded.exp * 1000 <= Date.now()
}

function normalizeRole(raw: unknown): Role {
  const candidate = Array.isArray(raw) ? raw[0] : raw
  if (typeof candidate === 'string' && VALID_ROLES.has(candidate as Role)) {
    return candidate as Role
  }
  return 'Patient'
}

export function decodeUser(token: string): AppUser | null {
  const decoded = parseJwtPayload(token)
  if (!decoded) return null

  // ASP.NET Core JWT claims (supports both long URI claims and short JWT claims)
  const rawRole =
    decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ?? decoded['role']
  const nameIdentifier =
    decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ??
    decoded['nameid'] ??
    decoded['sub']
  const email =
    decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] ??
    decoded['email']

  return {
    id: typeof nameIdentifier === 'string' || typeof nameIdentifier === 'number' ? String(nameIdentifier) : '',
    email: typeof email === 'string' ? email : '',
    role: normalizeRole(rawRole),
  }
}

export const accessTokenCache = () => useAuthStore.getState().accessToken
export const saveTokens = (tokens: AuthResultDto) => useAuthStore.getState().setTokens(tokens)
export const saveAccessToken = (token: string) =>
  useAuthStore.getState().setAccessToken(token)
export const saveRefreshToken = (token: string) =>
  useAuthStore.getState().setTokens({
    accessToken: useAuthStore.getState().accessToken ?? '',
    refreshToken: token,
  })
export const refreshTokenCache = () => useAuthStore.getState().refreshToken
export const clearAuth = () => useAuthStore.getState().logout()
