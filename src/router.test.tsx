import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AuthContextValue } from './auth/auth-context'
import { AuthProvider } from './auth/AuthContext'
import { routeTree } from './router'

function fakeAuth(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    token: null,
    tenantId: null,
    role: null,
    isAuthenticated: false,
    login: vi.fn(),
    logout: vi.fn(),
    ...overrides,
  }
}

function renderAt(path: string, auth: AuthContextValue) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
    context: { auth },
  })

  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <RouterProvider router={router} context={{ auth }} />
      </AuthProvider>
    </QueryClientProvider>,
  )
}

describe('app routing', () => {
  afterEach(() => {
    cleanup()
  })

  it('redirects an unauthenticated visitor from / to /login', async () => {
    renderAt('/', fakeAuth({ isAuthenticated: false }))

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
  })

  it('renders the dashboard at / for an authenticated visitor', async () => {
    renderAt('/', fakeAuth({ isAuthenticated: true, tenantId: 'tenant-1', role: 'OPERATOR' }))

    expect(await screen.findByText('Blobfish')).toBeInTheDocument()
  })

  it('renders the login page at /login without requiring auth', async () => {
    renderAt('/login', fakeAuth({ isAuthenticated: false }))

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
  })

  it('renders the registration page at /registro without requiring auth', async () => {
    renderAt('/registro', fakeAuth({ isAuthenticated: false }))

    expect(await screen.findByRole('heading', { name: 'Criar conta' })).toBeInTheDocument()
  })
})
