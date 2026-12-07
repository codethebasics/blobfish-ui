import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { STORAGE_KEY } from '../auth/auth-context'
import { apiClient } from '../lib/apiClient'
import { loginAs, renderApp } from '../test/renderApp'

describe('AuthenticatedLayout', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('shows navigation and the current page for an authenticated visitor', async () => {
    loginAs({ tenant_id: 'tenant-1', role: 'OPERATOR' })
    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Blobfish' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Agentes' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Métricas' })).toBeInTheDocument()
  })

  it('navigates between Agentes and Metricas', async () => {
    loginAs({ tenant_id: 'tenant-1', role: 'OPERATOR' })
    const user = userEvent.setup()
    renderApp('/')

    await user.click(await screen.findByRole('link', { name: 'Agentes' }))
    expect(await screen.findByRole('heading', { name: 'Agentes' })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Métricas' }))
    expect(await screen.findByRole('heading', { name: 'Métricas' })).toBeInTheDocument()
  })

  it('logs out, clears the session, and redirects to /login', async () => {
    loginAs({ tenant_id: 'tenant-1', role: 'OPERATOR' })
    const user = userEvent.setup()
    renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Sair' }))

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('redirects to /login when any request comes back 401', async () => {
    loginAs({ tenant_id: 'tenant-1', role: 'OPERATOR' })
    renderApp('/')
    await screen.findByRole('heading', { name: 'Blobfish' })

    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 401 }))
    await apiClient.get('/v1/agents').catch(() => {})

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
  })
})
