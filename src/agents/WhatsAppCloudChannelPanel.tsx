import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError } from '../lib/apiClient'
import { EmbeddedSignupCancelledError, launchWhatsAppSignup } from './metaEmbeddedSignup'
import { connectWhatsAppCloudChannel } from './whatsappCloudApi'

function connectErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    // 422 (agente nao provisionado) ja vem com mensagem especifica do backend.
    if (error.status === 422) {
      return error.message
    }
    if (error.status === 409) {
      return 'Esse número já está conectado a outro agente.'
    }
  }
  if (error instanceof Error) {
    return error.message
  }
  return 'Não foi possível conectar o WhatsApp Cloud. Tente novamente em instantes.'
}

export function WhatsAppCloudChannelPanel({
  agentId,
  provisioned,
  channelEnabled,
}: {
  agentId: string
  provisioned: boolean
  channelEnabled: boolean
}) {
  const [isLaunching, setIsLaunching] = useState(false)
  const [signupError, setSignupError] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const connectMutation = useMutation({
    mutationFn: (input: { code: string; phoneNumberId: string; wabaId: string }) =>
      connectWhatsAppCloudChannel(agentId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents', agentId] })
    },
  })

  async function handleConnect() {
    setSignupError(null)
    const appId = import.meta.env.VITE_META_APP_ID
    const configId = import.meta.env.VITE_META_CONFIG_ID
    if (!appId || !configId) {
      setSignupError(
        'Configuração da Meta ausente no frontend (VITE_META_APP_ID/VITE_META_CONFIG_ID).',
      )
      return
    }

    setIsLaunching(true)
    try {
      const result = await launchWhatsAppSignup(appId, configId)
      connectMutation.mutate(result)
    } catch (error) {
      if (!(error instanceof EmbeddedSignupCancelledError)) {
        setSignupError(connectErrorMessage(error))
      }
    } finally {
      setIsLaunching(false)
    }
  }

  const pending = isLaunching || connectMutation.isPending
  const errorMessage =
    signupError ?? (connectMutation.isError ? connectErrorMessage(connectMutation.error) : null)

  return (
    <div className="rounded-lg border border-slate-800 p-4">
      <h3 className="mb-3 text-sm font-medium text-slate-300">WhatsApp Cloud API</h3>

      {!provisioned && (
        <p className="text-sm text-slate-500">
          Disponível só para agentes provisionados pelo Blobfish.
        </p>
      )}

      {provisioned && channelEnabled && <p className="text-sm text-emerald-400">Conectado.</p>}

      {provisioned && !channelEnabled && (
        <div className="space-y-2">
          <button
            type="button"
            onClick={handleConnect}
            disabled={pending}
            className="rounded-md border border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:border-slate-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? 'Conectando...' : 'Conectar WhatsApp Cloud'}
          </button>
          {errorMessage && (
            <p role="alert" className="text-sm text-red-400">
              {errorMessage}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
