import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { STORAGE_KEY } from '../auth/auth-context'
import { renderApp } from '../test/renderApp'
import { fakeJwt } from '../test/fakeJwt'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

async function fillForm(user: ReturnType<typeof userEvent.setup>, password: string) {
  await user.type(await screen.findByLabelText('Nome da empresa'), 'Clinica Flor')
  await user.type(screen.getByLabelText('E-mail'), 'ana@example.com')
  await user.type(screen.getByLabelText('Senha'), password)
  await user.click(screen.getByRole('button', { name: 'Criar conta' }))
}

describe('RegisterPage', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('registers, auto-logs in, and redirects to the dashboard on success', async () => {
    const user = userEvent.setup()
    const token = fakeJwt({ tenant_id: 'tenant-1', role: 'OPERATOR' })
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ token }, 201))

    renderApp('/registro')
    await fillForm(user, 'segredo123')

    expect(await screen.findByRole('heading', { name: 'Blobfish' })).toBeInTheDocument()
    expect(sessionStorage.getItem(STORAGE_KEY)).toBe(token)

    const [, init] = vi.mocked(fetch).mock.calls[0]
    expect(init?.body).toBe(
      JSON.stringify({
        tenant_name: 'Clinica Flor',
        email: 'ana@example.com',
        password: 'segredo123',
      }),
    )
  })

  it('shows the backend message on a duplicate email (409) without calling login', async () => {
    const user = userEvent.setup()
    vi.mocked(fetch).mockResolvedValue(
      new Response('Esse email ja esta cadastrado', { status: 409 }),
    )

    renderApp('/registro')
    await fillForm(user, 'segredo123')

    expect(await screen.findByRole('alert')).toHaveTextContent('Esse email ja esta cadastrado')
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('validates the minimum password length on the client, without calling the backend', async () => {
    const user = userEvent.setup()
    renderApp('/registro')

    await fillForm(user, 'curta')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A senha precisa ter pelo menos 8 caracteres.',
    )
    expect(fetch).not.toHaveBeenCalled()
  })

  it('links back to the login page', async () => {
    const user = userEvent.setup()
    renderApp('/registro')

    await user.click(await screen.findByRole('link', { name: 'Entrar' }))

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
  })
})
