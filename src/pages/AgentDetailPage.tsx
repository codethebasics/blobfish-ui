import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from '@tanstack/react-router'
import { useState } from 'react'
import { deleteAgent, getAgent } from '../agents/agentsApi'

const STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pendente',
  CONNECTED: 'Conectado',
  FAILED: 'Falhou',
}

export function AgentDetailPage() {
  const { agentId } = useParams({ strict: false }) as { agentId: string }
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data, isLoading, isError } = useQuery({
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
      {isLoading && <p className="text-slate-400">Carregando agente...</p>}

      {isError && (
        <p role="alert" className="text-red-400">
          Não foi possível carregar o agente. Tente novamente em instantes.
        </p>
      )}

      {data && (
        <>
          <h1 className="mb-6 text-2xl font-semibold">{data.name}</h1>
          <dl className="space-y-3">
            <div>
              <dt className="text-sm text-slate-400">Status</dt>
              <dd>{STATUS_LABEL[data.status] ?? data.status}</dd>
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
                  <p role="alert" className="text-sm text-red-400">
                    Não foi possível remover o agente. Tente novamente em instantes.
                  </p>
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
