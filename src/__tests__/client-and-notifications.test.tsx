import { render, screen, waitFor } from '@testing-library/react'
import axios, { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, SESSION_EXPIRED_EVENT } from '../api/client'
import { ToastProvider } from '../components/ui/toast'
import { useAuthStore } from '../stores/auth'

function makeJwt(payload: Record<string, unknown>): string {
  const encode = (obj: Record<string, unknown>) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.sig`
}

function make401(config: InternalAxiosRequestConfig): AxiosError {
  return new AxiosError('Unauthorized', '401', config, null, {
    status: 401,
    statusText: 'Unauthorized',
    headers: {},
    config,
    data: { detail: 'Invalid token' },
  })
}

describe('API 401 refresh interceptor & session expiry notification', () => {
  const originalAdapter = api.defaults.adapter

  afterEach(() => {
    api.defaults.adapter = originalAdapter
    useAuthStore.getState().logout()
  })

  it('does not trigger refresh when /auth/login returns 401', async () => {
    useAuthStore.setState({
      accessToken: 'stale-access',
      refreshToken: 'stale-refresh',
      user: { id: '1', email: 'a@b.com', role: 'Patient' },
    })

    const refreshSpy = vi.spyOn(axios, 'post')
    api.defaults.adapter = async (config) => {
      throw make401(config)
    }

    await expect(api.post('/auth/login', { email: 'a@b.com', password: 'wrong' })).rejects.toThrow()
    expect(refreshSpy).not.toHaveBeenCalled()
  })

  it('deduplicates concurrent 401 refreshes and replays requests with new token', async () => {
    const oldToken = makeJwt({ role: 'Patient', sub: '1', email: 'p@clinic.com', iat: 100 })
    const newToken = makeJwt({ role: 'Patient', sub: '1', email: 'p@clinic.com', iat: 200 })

    useAuthStore.getState().setTokens({ accessToken: oldToken, refreshToken: 'old-refresh' })

    const refreshSpy = vi.spyOn(axios, 'post').mockResolvedValueOnce({
      data: { accessToken: newToken, refreshToken: 'new-refresh' },
    })

    api.defaults.adapter = async (config) => {
      const authHeader = config.headers instanceof AxiosHeaders
        ? config.headers.get('Authorization')
        : (config.headers as Record<string, string> | undefined)?.Authorization
      if (authHeader === `Bearer ${oldToken}`) {
        throw make401(config)
      }
      return {
        data: { ok: true, url: config.url },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }
    }

    const [res1, res2] = await Promise.all([api.get('/patients/me'), api.get('/notifications')])

    expect(refreshSpy).toHaveBeenCalledTimes(1)
    expect(res1.data).toEqual({ ok: true, url: '/patients/me' })
    expect(res2.data).toEqual({ ok: true, url: '/notifications' })
    expect(useAuthStore.getState().accessToken).toBe(newToken)
    expect(useAuthStore.getState().refreshToken).toBe('new-refresh')
  })

  it('clears auth and shows session-expired toast when refresh fails', async () => {
    const oldToken = makeJwt({ role: 'Patient', sub: '1', email: 'p@clinic.com' })
    useAuthStore.getState().setTokens({ accessToken: oldToken, refreshToken: 'bad-refresh' })

    const eventListener = vi.fn()
    window.addEventListener(SESSION_EXPIRED_EVENT, eventListener)

    render(
      <ToastProvider>
        <div>App</div>
      </ToastProvider>,
    )

    vi.spyOn(axios, 'post').mockRejectedValueOnce(new Error('refresh failed'))
    api.defaults.adapter = async (config) => {
      throw make401(config)
    }

    await expect(api.get('/patients/me')).rejects.toThrow()

    expect(useAuthStore.getState().accessToken).toBeNull()
    expect(eventListener).toHaveBeenCalledTimes(1)
    await waitFor(() => {
      expect(screen.getByText('انتهت جلستك، يُرجى تسجيل الدخول مرة أخرى')).toBeInTheDocument()
    })

    window.removeEventListener(SESSION_EXPIRED_EVENT, eventListener)
  })
})
