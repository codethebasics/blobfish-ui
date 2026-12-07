import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { AGENT_STATUS_BADGE_CLASS, AGENT_STATUS_LABEL } from '../agents/agentStatus'
import { listAgents } from '../agents/agentsApi'
import { EmptyMessage } from '../components/EmptyMessage'
import { ErrorMessage } from '../components/ErrorMessage'
import { LoadingMessage } from '../components/LoadingMessage'
import { getErrorMessage } from '../lib/errorMessage'

export function AgentsListPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['agents'],
    queryFn: listAgents,
  })

  return (
    <main className="mx-auto max-w-3xl px-6 py-8 text-slate-100">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Agentes</h1>
        <div className="flex gap-4">
          <Link to="/agentes/criar" className="text-sm font-medium text-sky-400 hover:underline">
            Criar agente novo
          </Link>
          <Link to="/agentes/novo" className="text-sm font-medium text-sky-400 hover:underline">
            Registrar agente existente
          </Link>
        </div>
      </div>

      {isLoading && <LoadingMessage>Carregando agentes...</LoadingMessage>}

      {isError && (
        <ErrorMessage>
          {getErrorMessage(error, {
            fallback: 'Não foi possível carregar os agentes. Tente novamente em instantes.',
          })}
        </ErrorMessage>
      )}

      {data && data.length === 0 && <EmptyMessage>Nenhum agente cadastrado ainda.</EmptyMessage>}

      {data && data.length > 0 && (
        <ul className="divide-y divide-slate-800 rounded-lg border border-slate-800">
          {data.map((agent) => (
            <li key={agent.id} className="flex items-center justify-between px-4 py-3">
              <div>
                <Link
                  to="/agentes/$agentId"
                  params={{ agentId: agent.id }}
                  className="font-medium hover:underline"
                >
                  {agent.name}
                </Link>
                <p className="text-sm text-slate-400">
                  {agent.provisioned ? 'Provisionado' : 'Registrado'}
                </p>
              </div>
              <span
                className={`rounded-full border px-2 py-1 text-xs ${AGENT_STATUS_BADGE_CLASS[agent.status]}`}
              >
                {AGENT_STATUS_LABEL[agent.status] ?? agent.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
