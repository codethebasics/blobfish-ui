import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { getAgent } from '../agents/agentsApi'

const STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pendente',
  CONNECTED: 'Conectado',
  FAILED: 'Falhou',
}

export function AgentDetailPage() {
  const { agentId } = useParams({ strict: false }) as { agentId: string }
  const { data, isLoading, isError } = useQuery({
    queryKey: ['agents', agentId],
    queryFn: () => getAgent(agentId),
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
        </>
      )}
    </main>
  )
}
