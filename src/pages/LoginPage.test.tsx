import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthContext'
import { useAuth } from '../auth/useAuth'
import { fakeJwt } from '../test/fakeJwt'
import { routeTree } from '../router'

function Root({ initialPath }: { initialPath: string }) {
  const auth = useAuth()
  const [router] = useState(() =>
    createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: [initialPath] }),
      context: { auth },
    }),
  )
  return <RouterProvider router={router} context={{ auth }} />
}

function renderApp(initialPath: string) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <Root initialPath={initialPath} />
      </AuthProvider>
    </QueryClientProvider>,
  )
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('LoginPage', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('logs in and redirects to the dashboard on success', async () => {
    const user = userEvent.setup()
    const token = fakeJwt({ tenant_id: 'tenant-1', role: 'OPERATOR' })
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ token }))

    renderApp('/login')

    await user.type(await screen.findByLabelText('E-mail'), 'ana@example.com')
    await user.type(screen.getByLabelText('Senha'), 'segredo123')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText('Blobfish')).toBeInTheDocument()
    expect(sessionStorage.getItem('blobfish.auth.token')).toBe(token)

    const [, init] = vi.mocked(fetch).mock.calls[0]
    expect(init?.body).toBe(JSON.stringify({ email: 'ana@example.com', password: 'segredo123' }))
  })

  it('shows a clear message on wrong credentials and stays on the login page', async () => {
    const user = userEvent.setup()
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 401 }))

    renderApp('/login')

    await user.type(await screen.findByLabelText('E-mail'), 'ana@example.com')
    await user.type(screen.getByLabelText('Senha'), 'errada')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.')
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(sessionStorage.getItem('blobfish.auth.token')).toBeNull()
  })

  it('links to the registration page', async () => {
    const user = userEvent.setup()
    renderApp('/login')

    await user.click(await screen.findByRole('link', { name: 'Criar conta' }))

    expect(await screen.findByRole('heading', { name: 'Criar conta' })).toBeInTheDocument()
  })
})
