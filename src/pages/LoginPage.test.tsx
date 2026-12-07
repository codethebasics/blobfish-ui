import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../test/renderApp'
import { fakeJwt } from '../test/fakeJwt'
import { STORAGE_KEY } from '../auth/auth-context'
import { markSessionExpired } from '../auth/sessionExpiredFlag'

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

    expect(await screen.findByRole('heading', { name: 'Blobfish' })).toBeInTheDocument()
    expect(sessionStorage.getItem(STORAGE_KEY)).toBe(token)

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
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('shows a session-expired notice once, when redirected here by an automatic 401 logout', async () => {
    markSessionExpired()

    renderApp('/login')

    expect(await screen.findByText('Sua sessão expirou. Entre novamente.')).toBeInTheDocument()
  })

  it('does not show the session-expired notice on an ordinary visit to /login', async () => {
    renderApp('/login')

    await screen.findByRole('heading', { name: 'Entrar' })
    expect(screen.queryByText('Sua sessão expirou. Entre novamente.')).not.toBeInTheDocument()
  })

  it('links to the registration page', async () => {
    const user = userEvent.setup()
    renderApp('/login')

    await user.click(await screen.findByRole('link', { name: 'Criar conta' }))

    expect(await screen.findByRole('heading', { name: 'Criar conta' })).toBeInTheDocument()
  })
})
