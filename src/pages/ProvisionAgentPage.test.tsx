import { cleanup, screen, waitFor } from '@testing-library/react'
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
  await user.type(await screen.findByLabelText('Nome'), 'Vendas')
  await user.type(screen.getByLabelText('Chave de API da Anthropic'), 'chave-anthropic')
  await user.type(screen.getByLabelText('Chave de API da OpenAI'), 'chave-openai')
  await user.click(screen.getByRole('button', { name: 'Criar agente' }))
}

describe('ProvisionAgentPage', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.stubGlobal('fetch', vi.fn())
    loginAs({ tenant_id: 'tenant-1', role: 'OPERATOR' })
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('shows a realistic loading message while provisioning (not instantaneous)', async () => {
    const user = userEvent.setup()
    let resolveRequest!: (response: Response) => void
    vi.mocked(fetch).mockImplementation((_url, init) => {
      if (init?.method === 'POST') {
        return new Promise<Response>((resolve) => {
          resolveRequest = resolve
        })
      }
      // GET subsequente (tela de detalhe apos navegar) - resolve na hora.
      return Promise.resolve(
        jsonResponse({
          id: 'a1',
          name: 'Vendas',
          base_url: 'https://agent-a1.blobfish.internal',
          status: 'CONNECTED',
          provisioned: true,
          created_at: '2026-12-07T00:00:00Z',
        }),
      )
    })

    renderApp('/agentes/criar')
    await fillForm(user)

    expect(await screen.findByText(/provisionando sua instância/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Provisionando...' })).toBeDisabled()

    resolveRequest(
      jsonResponse({
        id: 'a1',
        name: 'Vendas',
        base_url: 'https://agent-a1.blobfish.internal',
        status: 'CONNECTED',
        provisioned: true,
        created_at: '2026-12-07T00:00:00Z',
      }),
    )
    await screen.findByRole('heading', { name: 'Vendas' })
  })

  it('navigates to the agent detail page as CONNECTED on full success', async () => {
    const user = userEvent.setup()
    // mockImplementation (nao mockResolvedValue): precisa de um Response
    // novo por chamada - o POST e o GET subsequente da tela de detalhe nao
    // podem compartilhar a mesma instancia, o corpo so pode ser lido uma vez.
    vi.mocked(fetch).mockImplementation(() =>
      Promise.resolve(
        jsonResponse({
          id: 'a1',
          name: 'Vendas',
          base_url: 'https://agent-a1.blobfish.internal',
          status: 'CONNECTED',
          provisioned: true,
          created_at: '2026-12-07T00:00:00Z',
        }),
      ),
    )

    renderApp('/agentes/criar')
    await fillForm(user)

    expect(await screen.findByRole('heading', { name: 'Vendas' })).toBeInTheDocument()
    expect(screen.getByText('Conectado')).toBeInTheDocument()
    expect(screen.getByText('Provisionado')).toBeInTheDocument()
    expect(screen.queryByText(/teste de conexão com a ia falhou/i)).not.toBeInTheDocument()

    const postCall = vi.mocked(fetch).mock.calls.find(([, init]) => init?.method === 'POST')
    expect(postCall?.[1]?.body).toBe(
      JSON.stringify({
        name: 'Vendas',
        anthropic_api_key: 'chave-anthropic',
        openai_api_key: 'chave-openai',
      }),
    )
  })

  it('shows the FAILED state distinctly, with the removal action available, when the smoke test fails', async () => {
    const user = userEvent.setup()
    vi.mocked(fetch).mockImplementation(() =>
      Promise.resolve(
        jsonResponse({
          id: 'a1',
          name: 'Vendas',
          base_url: 'https://agent-a1.blobfish.internal',
          status: 'FAILED',
          provisioned: true,
          created_at: '2026-12-07T00:00:00Z',
        }),
      ),
    )

    renderApp('/agentes/criar')
    await fillForm(user)

    expect(await screen.findByRole('heading', { name: 'Vendas' })).toBeInTheDocument()
    expect(screen.getByText('Falhou')).toBeInTheDocument()
    expect(screen.getByText(/teste de conexão com a ia falhou/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remover agente' })).toBeInTheDocument()
  })

  it('shows the provisioning-failure message on 502 and stays on the form', async () => {
    const user = userEvent.setup()
    vi.mocked(fetch).mockResolvedValue(
      new Response('Bailey recusou a assinatura do webhook', { status: 502 }),
    )

    renderApp('/agentes/criar')
    await fillForm(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Bailey recusou a assinatura do webhook',
    )
  })

  it('is reachable from the agents list', async () => {
    const user = userEvent.setup()
    vi.mocked(fetch).mockResolvedValue(jsonResponse([]))

    renderApp('/agentes')

    await user.click(await screen.findByRole('link', { name: 'Criar agente novo' }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Criar agente novo' })).toBeInTheDocument()
    })
  })
})
