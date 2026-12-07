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

const AGENT_DTO = {
  id: 'a1',
  name: 'Recepção',
  base_url: 'https://bailey.clinica.com',
  status: 'CONNECTED',
  provisioned: false,
  created_at: '2026-12-01T10:00:00Z',
}

describe('AgentDetailPage', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.stubGlobal('fetch', vi.fn())
    loginAs({ tenant_id: 'tenant-1', role: 'OPERATOR' })
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('shows the agent details', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse(AGENT_DTO))

    renderApp('/agentes/a1')

    expect(await screen.findByRole('heading', { name: 'Recepção' })).toBeInTheDocument()
    expect(screen.getByText('Conectado')).toBeInTheDocument()
    expect(screen.getByText('Registrado')).toBeInTheDocument()
    expect(screen.getByText('https://bailey.clinica.com')).toBeInTheDocument()
  })

  it('shows an error message when the agent fails to load', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 404 }))

    renderApp('/agentes/a1')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar o agente.',
    )
  })

  it('is reachable from the agents list', async () => {
    const user = userEvent.setup()
    vi.mocked(fetch).mockImplementation((url) => {
      if (String(url).endsWith('/v1/agents')) {
        return Promise.resolve(jsonResponse([AGENT_DTO]))
      }
      return Promise.resolve(jsonResponse(AGENT_DTO))
    })

    renderApp('/agentes')

    await user.click(await screen.findByRole('link', { name: 'Recepção' }))

    expect(await screen.findByRole('heading', { name: 'Recepção' })).toBeInTheDocument()
    expect(screen.getByText('https://bailey.clinica.com')).toBeInTheDocument()
  })
})
