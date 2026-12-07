import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ErrorMessage } from '../components/ErrorMessage'
import { LoadingMessage } from '../components/LoadingMessage'
import { ApiError } from '../lib/apiClient'
import { getErrorMessage } from '../lib/errorMessage'
import {
  disconnectEvolutionChannel,
  getEvolutionStatus,
  startEvolutionPairing,
  toQrCodeDataUri,
} from './evolutionApi'

const POLL_INTERVAL_MS = 3000

function isPairingNotStarted(error: unknown): boolean {
  return error instanceof ApiError && error.status === 422
}

export function EvolutionChannelPanel({
  agentId,
  provisioned,
}: {
  agentId: string
  provisioned: boolean
}) {
  const [confirmingDisconnect, setConfirmingDisconnect] = useState(false)
  // So existe nesta sessao: o backend devolve o QR uma unica vez, no POST
  // que inicia o pareamento - um reload da pagina nao consegue mostra-lo
  // de novo (ver nota no ROADMAP).
  const [qrCodeBase64, setQrCodeBase64] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const statusQuery = useQuery({
    queryKey: ['evolution-status', agentId],
    queryFn: () => getEvolutionStatus(agentId),
    retry: false,
    // query.state.data fica com o ultimo valor bem-sucedido mesmo depois
    // de um erro (comportamento padrao do TanStack Query - erro nao limpa
    // data) - sem checar status === 'error' aqui, um 422 depois de
    // desconectar (pareamento removido) nunca para o polling, porque o
    // 'CONNECTING'/'CLOSE' antigo continua parecendo valido pra sempre.
    refetchInterval: (query) =>
      query.state.status !== 'error' && query.state.data && query.state.data.connectionState !== 'OPEN'
        ? POLL_INTERVAL_MS
        : false,
  })

  const startMutation = useMutation({
    mutationFn: () => startEvolutionPairing(agentId),
    onSuccess: (pairing) => {
      setQrCodeBase64(pairing.qrCodeBase64)
      queryClient.invalidateQueries({ queryKey: ['evolution-status', agentId] })
    },
  })

  const disconnectMutation = useMutation({
    mutationFn: () => disconnectEvolutionChannel(agentId),
    onSuccess: () => {
      setQrCodeBase64(null)
      setConfirmingDisconnect(false)
      queryClient.invalidateQueries({ queryKey: ['evolution-status', agentId] })
    },
  })

  const pairingNotStarted = isPairingNotStarted(statusQuery.error)
  const status = statusQuery.data

  const disconnectControls = confirmingDisconnect ? (
    <div className="space-y-2 rounded-md border border-red-800 bg-red-950/30 p-3">
      <p className="text-sm text-red-300">
        Tem certeza? Será necessário um novo pareamento (novo QR code) depois.
      </p>
      {disconnectMutation.isError && (
        <ErrorMessage>
          {getErrorMessage(disconnectMutation.error, {
            fallback: 'Não foi possível desconectar. Tente novamente em instantes.',
          })}
        </ErrorMessage>
      )}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => disconnectMutation.mutate()}
          disabled={disconnectMutation.isPending}
          className="rounded-md bg-red-700 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {disconnectMutation.isPending ? 'Desconectando...' : 'Sim, desconectar'}
        </button>
        <button
          type="button"
          onClick={() => setConfirmingDisconnect(false)}
          disabled={disconnectMutation.isPending}
          className="rounded-md border border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
        >
          Cancelar
        </button>
      </div>
    </div>
  ) : (
    <button
      type="button"
      onClick={() => setConfirmingDisconnect(true)}
      className="text-sm font-medium text-red-400 hover:text-red-300"
    >
      Desconectar
    </button>
  )

  return (
    <div className="rounded-lg border border-slate-800 p-4">
      <h3 className="mb-3 text-sm font-medium text-slate-300">WhatsApp (Evolution)</h3>

      {!provisioned && (
        <p className="text-sm text-slate-500">
          Disponível só para agentes provisionados pelo Blobfish.
        </p>
      )}

      {provisioned && statusQuery.isLoading && (
        <LoadingMessage>Verificando status da conexão...</LoadingMessage>
      )}

      {provisioned && pairingNotStarted && (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => startMutation.mutate()}
            disabled={startMutation.isPending}
            className="rounded-md border border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:border-slate-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {startMutation.isPending ? 'Conectando...' : 'Conectar WhatsApp (Evolution)'}
          </button>
          {startMutation.isError && (
            <ErrorMessage>
              {getErrorMessage(startMutation.error, {
                fallback: 'Não foi possível iniciar o pareamento. Tente novamente em instantes.',
              })}
            </ErrorMessage>
          )}
        </div>
      )}

      {provisioned && !pairingNotStarted && status && status.connectionState !== 'OPEN' && (
        <div className="space-y-3">
          {qrCodeBase64 ? (
            <>
              <img
                src={toQrCodeDataUri(qrCodeBase64)}
                alt="QR code para parear o WhatsApp"
                className="h-48 w-48 rounded-md border border-slate-700"
              />
              <p className="text-sm text-slate-400">Aguardando leitura do QR code...</p>
            </>
          ) : (
            <p className="text-sm text-slate-400">
              Pareamento iniciado numa sessão anterior, mas o QR code não está mais disponível para
              exibir. Desconecte e tente de novo.
            </p>
          )}
          {disconnectControls}
        </div>
      )}

      {provisioned && !pairingNotStarted && status && status.connectionState === 'OPEN' && (
        <div className="space-y-3">
          <p className="text-sm text-emerald-400">Conectado.</p>
          {disconnectControls}
        </div>
      )}
    </div>
  )
}
