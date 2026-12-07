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
  whatsapp_channel_enabled: false,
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

  it('renders the Canais section with the Evolution and WhatsApp Cloud panels', async () => {
    vi.mocked(fetch).mockImplementation((url) => {
      if (String(url).includes('/channels/evolution')) {
        return Promise.resolve(new Response('pareamento nao iniciado', { status: 422 }))
      }
      return Promise.resolve(jsonResponse(AGENT_DTO))
    })

    renderApp('/agentes/a1')
    await screen.findByRole('heading', { name: 'Recepção' })

    expect(screen.getByRole('heading', { name: 'Canais' })).toBeInTheDocument()
    expect(screen.getByText('WhatsApp (Evolution)')).toBeInTheDocument()
    expect(screen.getByText('WhatsApp Cloud API')).toBeInTheDocument()
    // AGENT_DTO nao e provisionado - os dois paineis mostram a mesma nota.
    expect(
      screen.getAllByText('Disponível só para agentes provisionados pelo Blobfish.'),
    ).toHaveLength(2)
  })

  it('shows a not-found message when the agent does not exist (404)', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 404 }))

    renderApp('/agentes/a1')

    expect(await screen.findByRole('alert')).toHaveTextContent('Não encontrado.')
  })

  it('shows a generic error message when the agent fails to load for another reason', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 500 }))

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

  it('requires explicit confirmation before deleting, and cancel backs out without calling the backend', async () => {
    const user = userEvent.setup()
    vi.mocked(fetch).mockResolvedValue(jsonResponse(AGENT_DTO))

    renderApp('/agentes/a1')
    await screen.findByRole('heading', { name: 'Recepção' })

    expect(screen.queryByText(/tem certeza/i)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Remover agente' }))
    expect(screen.getByText(/tem certeza/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByText(/tem certeza/i)).not.toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ method: 'DELETE' }),
    )
  })

  it('deletes the agent after confirming, refreshes the list, and goes back to /agentes', async () => {
    const user = userEvent.setup()
    vi.mocked(fetch).mockImplementation((url, init) => {
      if (init?.method === 'DELETE') {
        return Promise.resolve(new Response(null, { status: 204 }))
      }
      if (String(url).endsWith('/v1/agents')) {
        return Promise.resolve(jsonResponse([]))
      }
      return Promise.resolve(jsonResponse(AGENT_DTO))
    })

    renderApp('/agentes/a1')
    await screen.findByRole('heading', { name: 'Recepção' })

    await user.click(screen.getByRole('button', { name: 'Remover agente' }))
    await user.click(screen.getByRole('button', { name: 'Sim, remover' }))

    expect(await screen.findByRole('heading', { name: 'Agentes' })).toBeInTheDocument()
    const deleteCall = vi.mocked(fetch).mock.calls.find(([, init]) => init?.method === 'DELETE')
    expect(String(deleteCall?.[0])).toContain('/v1/agents/a1')
  })

  it('shows an error and stays on the page if deletion fails', async () => {
    const user = userEvent.setup()
    vi.mocked(fetch).mockImplementation((_url, init) => {
      if (init?.method === 'DELETE') {
        return Promise.resolve(new Response(null, { status: 500 }))
      }
      return Promise.resolve(jsonResponse(AGENT_DTO))
    })

    renderApp('/agentes/a1')
    await screen.findByRole('heading', { name: 'Recepção' })

    await user.click(screen.getByRole('button', { name: 'Remover agente' }))
    await user.click(screen.getByRole('button', { name: 'Sim, remover' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível remover o agente.')
    expect(screen.getByRole('heading', { name: 'Recepção' })).toBeInTheDocument()
  })
})
