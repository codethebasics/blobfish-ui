import { cleanup, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loginAs, renderApp } from '../test/renderApp'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('AgentsListPage', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.stubGlobal('fetch', vi.fn())
    loginAs({ tenant_id: 'tenant-1', role: 'OPERATOR' })
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('lists agents with their status and type (registrado vs. provisionado)', async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse([
        {
          id: 'a1',
          name: 'Recepção',
          base_url: 'https://bailey.clinica.com',
          status: 'CONNECTED',
          provisioned: false,
          created_at: '2026-12-01T00:00:00Z',
        },
        {
          id: 'a2',
          name: 'Vendas',
          base_url: 'https://agent-a2.blobfish.internal',
          status: 'FAILED',
          provisioned: true,
          created_at: '2026-12-02T00:00:00Z',
        },
      ]),
    )

    renderApp('/agentes')

    expect(await screen.findByText('Recepção')).toBeInTheDocument()
    expect(screen.getByText('Registrado')).toBeInTheDocument()
    expect(screen.getByText('Conectado')).toBeInTheDocument()

    expect(screen.getByText('Vendas')).toBeInTheDocument()
    expect(screen.getByText('Provisionado')).toBeInTheDocument()
    expect(screen.getByText('Falhou')).toBeInTheDocument()
  })

  it('shows an empty state when the tenant has no agents', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse([]))

    renderApp('/agentes')

    expect(await screen.findByText('Nenhum agente cadastrado ainda.')).toBeInTheDocument()
  })

  it('shows an error message when the list fails to load', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 500 }))

    renderApp('/agentes')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os agentes.',
    )
  })
})
