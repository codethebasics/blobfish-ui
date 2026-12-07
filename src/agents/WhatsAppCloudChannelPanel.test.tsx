import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EmbeddedSignupCancelledError } from './metaEmbeddedSignup'
import { WhatsAppCloudChannelPanel } from './WhatsAppCloudChannelPanel'

const { launchWhatsAppSignup } = vi.hoisted(() => ({ launchWhatsAppSignup: vi.fn() }))

vi.mock('./metaEmbeddedSignup', async () => {
  const actual =
    await vi.importActual<typeof import('./metaEmbeddedSignup')>('./metaEmbeddedSignup')
  return { ...actual, launchWhatsAppSignup }
})

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function renderPanel(props: { provisioned: boolean; channelEnabled: boolean }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <WhatsAppCloudChannelPanel agentId="a1" {...props} />
    </QueryClientProvider>,
  )
}

describe('WhatsAppCloudChannelPanel', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
    vi.stubEnv('VITE_META_APP_ID', 'app-123')
    vi.stubEnv('VITE_META_CONFIG_ID', 'config-456')
    launchWhatsAppSignup.mockReset()
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('disables the feature for an agent that is not provisioned', () => {
    renderPanel({ provisioned: false, channelEnabled: false })

    expect(
      screen.getByText('Disponível só para agentes provisionados pelo Blobfish.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Conectar WhatsApp Cloud' }),
    ).not.toBeInTheDocument()
  })

  it('shows "Conectado." when the channel is already enabled, with no button', () => {
    renderPanel({ provisioned: true, channelEnabled: true })

    expect(screen.getByText('Conectado.')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Conectar WhatsApp Cloud' }),
    ).not.toBeInTheDocument()
  })

  it('completes the signup and connects the channel on success', async () => {
    const user = userEvent.setup()
    launchWhatsAppSignup.mockResolvedValue({ code: 'code-1', phoneNumberId: 'p1', wabaId: 'w1' })
    vi.mocked(fetch).mockResolvedValue(jsonResponse({}, 201))

    renderPanel({ provisioned: true, channelEnabled: false })

    await user.click(screen.getByRole('button', { name: 'Conectar WhatsApp Cloud' }))

    expect(launchWhatsAppSignup).toHaveBeenCalledWith('app-123', 'config-456')
    await vi.waitFor(() => {
      const [, init] = vi.mocked(fetch).mock.calls[0]
      expect(init?.body).toBe(
        JSON.stringify({ code: 'code-1', phone_number_id: 'p1', waba_id: 'w1' }),
      )
    })
  })

  it('shows nothing (no error) when the user cancels the Meta popup', async () => {
    const user = userEvent.setup()
    launchWhatsAppSignup.mockRejectedValue(new EmbeddedSignupCancelledError())

    renderPanel({ provisioned: true, channelEnabled: false })

    await user.click(screen.getByRole('button', { name: 'Conectar WhatsApp Cloud' }))

    expect(
      await screen.findByRole('button', { name: 'Conectar WhatsApp Cloud' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('shows the Meta error message when the signup itself fails', async () => {
    const user = userEvent.setup()
    launchWhatsAppSignup.mockRejectedValue(new Error('numero ja usado em outro WABA'))

    renderPanel({ provisioned: true, channelEnabled: false })

    await user.click(screen.getByRole('button', { name: 'Conectar WhatsApp Cloud' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('numero ja usado em outro WABA')
  })

  it('shows the backend message on 409 (number already connected elsewhere)', async () => {
    const user = userEvent.setup()
    launchWhatsAppSignup.mockResolvedValue({ code: 'code-1', phoneNumberId: 'p1', wabaId: 'w1' })
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 409 }))

    renderPanel({ provisioned: true, channelEnabled: false })

    await user.click(screen.getByRole('button', { name: 'Conectar WhatsApp Cloud' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('já está conectado a outro agente')
  })

  it('warns when the Meta app id/config id are not configured, without calling the SDK', async () => {
    vi.stubEnv('VITE_META_APP_ID', '')
    const user = userEvent.setup()

    renderPanel({ provisioned: true, channelEnabled: false })

    await user.click(screen.getByRole('button', { name: 'Conectar WhatsApp Cloud' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Configuração da Meta ausente')
    expect(launchWhatsAppSignup).not.toHaveBeenCalled()
  })
})
