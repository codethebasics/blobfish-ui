import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EVENT_TYPE_LABEL } from '../metrics/eventTypes'
import { loginAs, renderApp } from '../test/renderApp'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const AGENTS = [
  {
    id: 'a1',
    name: 'Recepção',
    base_url: 'https://bailey.clinica.com',
    status: 'CONNECTED',
    provisioned: false,
    created_at: '2026-12-01T00:00:00Z',
  },
]

describe('MetricsPage', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.stubGlobal('fetch', vi.fn())
    loginAs({ tenant_id: 'tenant-1', role: 'OPERATOR' })
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  function stubFetch() {
    vi.mocked(fetch).mockImplementation((url) => {
      const href = String(url)
      if (href.includes('/v1/agents') && !href.includes('metrics')) {
        return Promise.resolve(jsonResponse(AGENTS))
      }
      if (href.includes('/v1/agents/a1/metrics')) {
        return Promise.resolve(jsonResponse({ from: '', to: '', counts: { 'lead.qualified': 2 } }))
      }
      if (href.includes('/v1/tenants/me/metrics')) {
        return Promise.resolve(jsonResponse({ from: '', to: '', counts: { 'lead.qualified': 9 } }))
      }
      return Promise.resolve(jsonResponse({ from: '', to: '', counts: {} }))
    })
  }

  it('loads the tenant-wide dashboard by default, for the last 7 days', async () => {
    stubFetch()

    renderApp('/metricas')

    await screen.findByText(/eventos por tipo — todos os agentes/i)
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/v1/tenants/me/metrics?'),
        expect.anything(),
      )
    })

    const call = vi
      .mocked(fetch)
      .mock.calls.find(([url]) => String(url).includes('/v1/tenants/me/metrics'))
    const queryUrl = new URL(String(call?.[0]))
    const from = new Date(queryUrl.searchParams.get('from')!)
    const to = new Date(queryUrl.searchParams.get('to')!)
    const spanDays = Math.round((to.getTime() - from.getTime()) / (24 * 60 * 60 * 1000))
    expect(spanDays).toBe(7)
  })

  it('switches to a single agent dashboard via the selector', async () => {
    const user = userEvent.setup()
    stubFetch()

    renderApp('/metricas')
    await screen.findByText(/eventos por tipo — todos os agentes/i)

    await user.selectOptions(screen.getByLabelText('Agente'), 'a1')

    expect(await screen.findByText(/eventos por tipo — recepção/i)).toBeInTheDocument()
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/v1/agents/a1/metrics?'),
        expect.anything(),
      )
    })
  })

  it('refetches with a different range when a preset is clicked', async () => {
    const user = userEvent.setup()
    stubFetch()

    renderApp('/metricas')
    await screen.findByText(/eventos por tipo — todos os agentes/i)

    await user.click(screen.getByRole('button', { name: 'Últimos 30 dias' }))

    await waitFor(() => {
      const calls = vi
        .mocked(fetch)
        .mock.calls.filter(([url]) => String(url).includes('/v1/tenants/me/metrics'))
      expect(calls.length).toBeGreaterThan(1)
      const lastCall = calls.at(-1)
      const queryUrl = new URL(String(lastCall?.[0]))
      const from = new Date(queryUrl.searchParams.get('from')!)
      const to = new Date(queryUrl.searchParams.get('to')!)
      const spanDays = Math.round((to.getTime() - from.getTime()) / (24 * 60 * 60 * 1000))
      expect(spanDays).toBe(30)
    })
  })

  it('shows an error message when metrics fail to load', async () => {
    vi.mocked(fetch).mockImplementation((url) => {
      const href = String(url)
      if (href.includes('/v1/agents') && !href.includes('metrics')) {
        return Promise.resolve(jsonResponse(AGENTS))
      }
      return Promise.resolve(new Response(null, { status: 500 }))
    })

    renderApp('/metricas')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar as métricas.',
    )
  })

  it('zero-fills and labels every known event type in the table view', async () => {
    const user = userEvent.setup()
    stubFetch()

    renderApp('/metricas')
    await screen.findByText(/eventos por tipo — todos os agentes/i)

    await user.click(screen.getByText('Ver dados em tabela'))

    expect(screen.getByText(EVENT_TYPE_LABEL['lead.qualified']).closest('tr')).toHaveTextContent(
      '9',
    )
    expect(screen.getByText(EVENT_TYPE_LABEL['kb.miss']).closest('tr')).toHaveTextContent('0')
  })
})
