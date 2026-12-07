import { act, cleanup, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '../lib/apiClient'
import { fakeJwt } from '../test/fakeJwt'
import { STORAGE_KEY } from './auth-context'
import { consumeSessionExpiredFlag } from './sessionExpiredFlag'
import { AuthProvider } from './AuthContext'
import { useAuth } from './useAuth'

function wrapper({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>
}

describe('AuthProvider', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('starts unauthenticated with no stored token', () => {
    const { result } = renderHook(() => useAuth(), { wrapper })

    expect(result.current.isAuthenticated).toBe(false)
    expect(result.current.tenantId).toBeNull()
    expect(result.current.role).toBeNull()
  })

  it('decodes tenant_id/role on login and marks as authenticated', () => {
    const { result } = renderHook(() => useAuth(), { wrapper })

    act(() => {
      result.current.login(fakeJwt({ tenant_id: 'tenant-1', role: 'OPERATOR' }))
    })

    expect(result.current.isAuthenticated).toBe(true)
    expect(result.current.tenantId).toBe('tenant-1')
    expect(result.current.role).toBe('OPERATOR')
  })

  it('persists the token across remounts via sessionStorage', () => {
    const { result, unmount } = renderHook(() => useAuth(), { wrapper })

    act(() => {
      result.current.login(fakeJwt({ tenant_id: 'tenant-1', role: 'OPERATOR' }))
    })
    unmount()

    const { result: afterReload } = renderHook(() => useAuth(), { wrapper })

    expect(afterReload.current.isAuthenticated).toBe(true)
    expect(afterReload.current.tenantId).toBe('tenant-1')
  })

  it('clears a malformed stored token instead of crashing', () => {
    sessionStorage.setItem(STORAGE_KEY, 'not-a-jwt')

    const { result } = renderHook(() => useAuth(), { wrapper })

    expect(result.current.isAuthenticated).toBe(false)
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('logout clears state and removes the Authorization header from future requests', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }),
    )
    const { result } = renderHook(() => useAuth(), { wrapper })

    act(() => {
      result.current.login(fakeJwt({ tenant_id: 'tenant-1', role: 'OPERATOR' }))
    })
    act(() => {
      result.current.logout()
    })

    expect(result.current.isAuthenticated).toBe(false)
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()

    await apiClient.get('/v1/agents')
    const [, init] = vi.mocked(fetch).mock.calls[0]
    const headers = init?.headers as Headers
    expect(headers.has('Authorization')).toBe(false)
  })

  it('does not set the session-expired flag on a manual logout', () => {
    const { result } = renderHook(() => useAuth(), { wrapper })

    act(() => {
      result.current.login(fakeJwt({ tenant_id: 'tenant-1', role: 'OPERATOR' }))
    })
    act(() => {
      result.current.logout()
    })

    expect(consumeSessionExpiredFlag()).toBe(false)
  })

  it('logs out automatically when apiClient reports a 401', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 401 }))
    const { result } = renderHook(() => useAuth(), { wrapper })

    act(() => {
      result.current.login(fakeJwt({ tenant_id: 'tenant-1', role: 'OPERATOR' }))
    })

    await act(async () => {
      await apiClient.get('/v1/agents').catch(() => {})
    })

    expect(result.current.isAuthenticated).toBe(false)
  })

  it('sets the session-expired flag when the automatic 401 logout happens (unlike manual logout)', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 401 }))
    const { result } = renderHook(() => useAuth(), { wrapper })

    act(() => {
      result.current.login(fakeJwt({ tenant_id: 'tenant-1', role: 'OPERATOR' }))
    })

    await act(async () => {
      await apiClient.get('/v1/agents').catch(() => {})
    })

    expect(consumeSessionExpiredFlag()).toBe(true)
  })
})
