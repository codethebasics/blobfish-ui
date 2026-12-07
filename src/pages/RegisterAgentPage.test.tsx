import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loginAs, renderApp } from '../test/renderApp'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

async function fillForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText('Nome'), 'Recepção')
  await user.type(screen.getByLabelText('URL da Bailey'), 'https://bailey.clinica.com')
  await user.type(screen.getByLabelText('Chave de API da Bailey'), 'chave-valida')
  await user.click(screen.getByRole('button', { name: 'Registrar agente' }))
}

describe('RegisterAgentPage', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.stubGlobal('fetch', vi.fn())
    loginAs({ tenant_id: 'tenant-1', role: 'OPERATOR' })
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('registers the agent, refreshes the list, and goes back to /agentes', async () => {
    const user = userEvent.setup()
    vi.mocked(fetch).mockImplementation((_url, init) => {
      if (init?.method === 'POST') {
        return Promise.resolve(
          jsonResponse(
            {
              id: 'a1',
              name: 'Recepção',
              base_url: 'https://bailey.clinica.com',
              status: 'CONNECTED',
              provisioned: false,
              created_at: '2026-12-07T00:00:00Z',
            },
            201,
          ),
        )
      }
      return Promise.resolve(
        jsonResponse([
          {
            id: 'a1',
            name: 'Recepção',
            base_url: 'https://bailey.clinica.com',
            status: 'CONNECTED',
            provisioned: false,
            created_at: '2026-12-07T00:00:00Z',
          },
        ]),
      )
    })

    renderApp('/agentes/novo')
    await fillForm(user)

    expect(await screen.findByRole('heading', { name: 'Agentes' })).toBeInTheDocument()
    expect(await screen.findByText('Recepção')).toBeInTheDocument()

    const postCall = vi.mocked(fetch).mock.calls.find(([, init]) => init?.method === 'POST')
    expect(postCall?.[1]?.body).toBe(
      JSON.stringify({
        name: 'Recepção',
        base_url: 'https://bailey.clinica.com',
        api_key_bailey: 'chave-valida',
      }),
    )
  })

  it('shows the Bailey-specific message on insufficient scope (422)', async () => {
    const user = userEvent.setup()
    vi.mocked(fetch).mockResolvedValue(
      new Response('api_key_bailey invalida ou sem o escopo events:manage', { status: 422 }),
    )

    renderApp('/agentes/novo')
    await fillForm(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'api_key_bailey invalida ou sem o escopo events:manage',
    )
  })

  it('is reachable from the agents list', async () => {
    const user = userEvent.setup()
    vi.mocked(fetch).mockResolvedValue(jsonResponse([]))

    renderApp('/agentes')

    await user.click(await screen.findByRole('link', { name: 'Registrar agente existente' }))

    expect(
      await screen.findByRole('heading', { name: 'Registrar agente existente' }),
    ).toBeInTheDocument()
  })
})
