import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from '@tanstack/react-router'
import { useState } from 'react'
import { AGENT_STATUS_BADGE_CLASS, AGENT_STATUS_LABEL } from '../agents/agentStatus'
import { deleteAgent, getAgent } from '../agents/agentsApi'
import { EvolutionChannelPanel } from '../agents/EvolutionChannelPanel'
import { WhatsAppCloudChannelPanel } from '../agents/WhatsAppCloudChannelPanel'
import { ErrorMessage } from '../components/ErrorMessage'
import { LoadingMessage } from '../components/LoadingMessage'
import { getErrorMessage } from '../lib/errorMessage'

export function AgentDetailPage() {
  const { agentId } = useParams({ strict: false }) as { agentId: string }
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['agents', agentId],
    queryFn: () => getAgent(agentId),
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteAgent(agentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] })
      navigate({ to: '/agentes' })
    },
  })

  return (
    <main className="mx-auto max-w-2xl px-6 py-8 text-slate-100">
      {isLoading && <LoadingMessage>Carregando agente...</LoadingMessage>}

      {isError && (
        <ErrorMessage>
          {getErrorMessage(error, {
            fallback: 'Não foi possível carregar o agente. Tente novamente em instantes.',
          })}
        </ErrorMessage>
      )}

      {data && (
        <>
          <h1 className="mb-6 text-2xl font-semibold">{data.name}</h1>
          <dl className="space-y-3">
            <div>
              <dt className="text-sm text-slate-400">Status</dt>
              <dd>
                <span
                  className={`rounded-full border px-2 py-1 text-xs ${AGENT_STATUS_BADGE_CLASS[data.status]}`}
                >
                  {AGENT_STATUS_LABEL[data.status] ?? data.status}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-slate-400">Tipo</dt>
              <dd>{data.provisioned ? 'Provisionado' : 'Registrado'}</dd>
            </div>
            <div>
              <dt className="text-sm text-slate-400">URL da Bailey</dt>
              <dd>{data.baseUrl}</dd>
            </div>
            <div>
              <dt className="text-sm text-slate-400">Criado em</dt>
              <dd>{new Date(data.createdAt).toLocaleString('pt-BR')}</dd>
            </div>
          </dl>

          {data.status === 'FAILED' && (
            <p className="mt-6 rounded-md border border-red-800 bg-red-950/30 p-4 text-sm text-red-300">
              O provisionamento criou a instância e assinou os eventos, mas o teste de conexão com a
              IA falhou (chave inválida ou sem créditos, por exemplo). A instância continua
              existindo — você pode removê-la e tentar criar o agente de novo.
            </p>
          )}

          <div className="mt-8 space-y-3">
            <h2 className="text-sm font-medium text-slate-400">Canais</h2>
            <EvolutionChannelPanel agentId={data.id} provisioned={data.provisioned} />
            <WhatsAppCloudChannelPanel
              agentId={data.id}
              provisioned={data.provisioned}
              channelEnabled={data.whatsAppChannelEnabled}
            />
          </div>

          <div className="mt-8">
            {!confirmingDelete && (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="rounded-md border border-red-800 px-4 py-2 text-sm font-medium text-red-400 transition hover:border-red-600 hover:text-red-300"
              >
                Remover agente
              </button>
            )}

            {confirmingDelete && (
              <div className="space-y-3 rounded-md border border-red-800 bg-red-950/30 p-4">
                <p className="text-sm">
                  Tem certeza que deseja remover <strong>{data.name}</strong>? Essa ação não pode
                  ser desfeita
                  {data.provisioned ? ' e vai desprovisionar o container desta instância.' : '.'}
                </p>

                {deleteMutation.isError && (
                  <ErrorMessage>
                    {getErrorMessage(deleteMutation.error, {
                      fallback: 'Não foi possível remover o agente. Tente novamente em instantes.',
                    })}
                  </ErrorMessage>
                )}

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate()}
                    disabled={deleteMutation.isPending}
                    className="rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {deleteMutation.isPending ? 'Removendo...' : 'Sim, remover'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    disabled={deleteMutation.isPending}
                    className="rounded-md border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </main>
  )
}
