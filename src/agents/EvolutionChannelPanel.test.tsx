import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EvolutionChannelPanel } from './EvolutionChannelPanel'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function renderPanel(provisioned: boolean) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <EvolutionChannelPanel agentId="a1" provisioned={provisioned} />
    </QueryClientProvider>,
  )
}

describe('EvolutionChannelPanel', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('disables the feature for an agent that is not provisioned', async () => {
    renderPanel(false)

    expect(
      await screen.findByText('Disponível só para agentes provisionados pelo Blobfish.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Conectar WhatsApp (Evolution)' }),
    ).not.toBeInTheDocument()
  })

  it('shows a loading message while the initial status check is in flight', async () => {
    let resolveStatus!: (response: Response) => void
    vi.mocked(fetch).mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveStatus = resolve
        }),
    )

    renderPanel(true)

    expect(await screen.findByText('Verificando status da conexão...')).toBeInTheDocument()

    resolveStatus(new Response('pareamento nao iniciado', { status: 422 }))
    expect(
      await screen.findByRole('button', { name: 'Conectar WhatsApp (Evolution)' }),
    ).toBeInTheDocument()
  })

  it('shows the QR code after starting pairing, then "Conectado." once the status flips to OPEN', async () => {
    const user = userEvent.setup()
    let statusCall = 0
    vi.mocked(fetch).mockImplementation((_url, init) => {
      if (init?.method === 'POST') {
        return Promise.resolve(jsonResponse({ instance_name: 'a1', qr_code_base64: 'abc123' }, 201))
      }
      if (init?.method === 'DELETE') {
        return Promise.resolve(new Response(null, { status: 204 }))
      }
      // GET: 422 (nao iniciado) antes do POST; CONNECTING logo depois; OPEN na 2a chamada em diante.
      statusCall += 1
      if (statusCall === 1) {
        return Promise.resolve(new Response('pareamento nao iniciado', { status: 422 }))
      }
      if (statusCall === 2) {
        return Promise.resolve(
          jsonResponse({ connection_state: 'CONNECTING', channel_enabled: false }),
        )
      }
      return Promise.resolve(jsonResponse({ connection_state: 'OPEN', channel_enabled: true }))
    })

    renderPanel(true)

    await user.click(await screen.findByRole('button', { name: 'Conectar WhatsApp (Evolution)' }))

    const qr = await screen.findByAltText('QR code para parear o WhatsApp')
    expect(qr).toHaveAttribute('src', 'data:image/png;base64,abc123')
    expect(screen.getByText('Aguardando leitura do QR code...')).toBeInTheDocument()

    await waitFor(() => expect(screen.getByText('Conectado.')).toBeInTheDocument(), {
      timeout: 6000,
    })
  }, 10000)

  it('shows a reload-limitation message when the status already has a pairing but no QR in memory', async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ connection_state: 'CONNECTING', channel_enabled: false }),
    )

    renderPanel(true)

    expect(
      await screen.findByText(/qr code não está mais disponível para exibir/i),
    ).toBeInTheDocument()
  })

  it('requires confirmation before disconnecting, and cancel does not call the backend', async () => {
    const user = userEvent.setup()
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ connection_state: 'OPEN', channel_enabled: true }),
    )

    renderPanel(true)
    await screen.findByText('Conectado.')

    await user.click(screen.getByRole('button', { name: 'Desconectar' }))
    expect(screen.getByText(/será necessário um novo pareamento/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByText(/será necessário um novo pareamento/i)).not.toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ method: 'DELETE' }),
    )
  })

  it('stops polling the status after disconnecting a pairing that never reached OPEN', async () => {
    const user = userEvent.setup()
    let started = false
    let disconnected = false
    let getCallsAfterDisconnect = 0
    vi.mocked(fetch).mockImplementation((_url, init) => {
      if (init?.method === 'POST') {
        started = true
        return Promise.resolve(jsonResponse({ instance_name: 'a1', qr_code_base64: 'abc123' }, 201))
      }
      if (init?.method === 'DELETE') {
        disconnected = true
        return Promise.resolve(new Response(null, { status: 204 }))
      }
      // GET: nunca chega a OPEN (QR nunca escaneado) - 422 antes de iniciar
      // e de novo depois de desconectar, CONNECTING so enquanto pareando.
      if (disconnected) {
        getCallsAfterDisconnect += 1
        return Promise.resolve(new Response('pareamento nao iniciado', { status: 422 }))
      }
      if (!started) {
        return Promise.resolve(new Response('pareamento nao iniciado', { status: 422 }))
      }
      return Promise.resolve(jsonResponse({ connection_state: 'CONNECTING', channel_enabled: false }))
    })

    renderPanel(true)

    await user.click(await screen.findByRole('button', { name: 'Conectar WhatsApp (Evolution)' }))
    await screen.findByAltText('QR code para parear o WhatsApp')

    await user.click(screen.getByRole('button', { name: 'Desconectar' }))
    await user.click(screen.getByRole('button', { name: 'Sim, desconectar' }))

    expect(
      await screen.findByRole('button', { name: 'Conectar WhatsApp (Evolution)' }),
    ).toBeInTheDocument()

    const callsRightAfterDisconnect = getCallsAfterDisconnect
    expect(callsRightAfterDisconnect).toBeGreaterThan(0)

    // POLL_INTERVAL_MS e 3000 - espera mais que isso pra provar que o
    // polling realmente parou, nao so que ainda nao disparou de novo.
    await new Promise((resolve) => setTimeout(resolve, 4000))

    expect(getCallsAfterDisconnect).toBe(callsRightAfterDisconnect)
  }, 10000)

  it('disconnects after confirming and goes back to the connect button', async () => {
    const user = userEvent.setup()
    let disconnected = false
    vi.mocked(fetch).mockImplementation((_url, init) => {
      if (init?.method === 'DELETE') {
        disconnected = true
        return Promise.resolve(new Response(null, { status: 204 }))
      }
      if (disconnected) {
        return Promise.resolve(new Response('pareamento nao iniciado', { status: 422 }))
      }
      return Promise.resolve(jsonResponse({ connection_state: 'OPEN', channel_enabled: true }))
    })

    renderPanel(true)
    await screen.findByText('Conectado.')

    await user.click(screen.getByRole('button', { name: 'Desconectar' }))
    await user.click(screen.getByRole('button', { name: 'Sim, desconectar' }))

    expect(
      await screen.findByRole('button', { name: 'Conectar WhatsApp (Evolution)' }),
    ).toBeInTheDocument()
  })
})
