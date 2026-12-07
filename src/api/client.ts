import axios, { AxiosError } from 'axios'
import {
  accessTokenCache,
  clearAuth,
  refreshTokenCache,
  saveTokens,
} from '../stores/auth'
import { tr } from '../stores/language'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''
export const SESSION_EXPIRED_EVENT = 'clinic:session-expired'

function notifySessionExpired() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT))
  }
}

export const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = accessTokenCache()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let refreshing: Promise<string> | null = null

async function refreshAccessToken(): Promise<string> {
  const refreshToken = refreshTokenCache()
  if (!refreshToken) throw new Error('no-refresh-token')

  const { data } = await axios.post<{ accessToken: string; refreshToken: string }>(
    `${API_BASE_URL}/api/auth/refresh`,
    { refreshToken },
  )
  saveTokens(data)
  return data.accessToken
}

function isAuthEndpoint(url?: string): boolean {
  if (!url) return false
  return url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/refresh')
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (typeof error.config & { _retry?: boolean }) | undefined
    const status = error.response?.status

    // Business errors (400), rate limit (429), and auth endpoint 401s pass through for the UI to show
    if (!original || !status || status !== 401 || isAuthEndpoint(original.url)) {
      return Promise.reject(error)
    }

    if (original._retry) {
      const hadSession = Boolean(accessTokenCache() || refreshTokenCache())
      clearAuth()
      if (hadSession) notifySessionExpired()
      return Promise.reject(error)
    }

    original._retry = true

    try {
      if (!refreshing) {
        refreshing = refreshAccessToken().finally(() => {
          refreshing = null
        })
      }
      const newToken = await refreshing
      original.headers.Authorization = `Bearer ${newToken}`
      return api(original)
    } catch {
      const hadSession = Boolean(accessTokenCache() || refreshTokenCache())
      clearAuth()
      if (hadSession) notifySessionExpired()
      return Promise.reject(error)
    }
  },
)

// Extract a readable message from the API error.
// The backend returns either a bare JSON string or PascalCase ProblemDetails.
function firstMessage(data: unknown): string | undefined {
  if (typeof data === 'string') return data || undefined
  if (!data || typeof data !== 'object') return undefined

  const record = data as Record<string, unknown>
  for (const key of ['detail', 'Detail', 'error', 'Error', 'message', 'Message', 'title', 'Title']) {
    const value = record[key]
    if (typeof value === 'string' && value.trim()) return value
  }

  const errors = record['errors'] ?? record['Errors']
  if (errors && typeof errors === 'object') {
    for (const value of Object.values(errors as Record<string, unknown>)) {
      if (Array.isArray(value) && typeof value[0] === 'string') return value[0]
      if (typeof value === 'string' && value.trim()) return value
    }
  }
  return undefined
}

export function getApiError(error: unknown, fallback = tr('حصل خطأ غير متوقع', 'An unexpected error occurred')): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status
    if (status === 429) return tr('عدد كبير من المحاولات، حاول بعد دقيقة', 'Too many requests, please try again in a minute')
    const message = firstMessage(error.response?.data)
    if (message) return message
    return status
      ? tr(`حدث خطأ في الطلب (${status})`, `Request failed (${status})`)
      : error.message
  }
  if (error instanceof Error && error.message) return error.message
  return fallback
}