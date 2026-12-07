import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { listAgents } from '../agents/agentsApi'

const STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pendente',
  CONNECTED: 'Conectado',
  FAILED: 'Falhou',
}

export function AgentsListPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['agents'],
    queryFn: listAgents,
  })

  return (
    <main className="mx-auto max-w-3xl px-6 py-8 text-slate-100">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Agentes</h1>
        <Link to="/agentes/novo" className="text-sm font-medium text-sky-400 hover:underline">
          Registrar agente existente
        </Link>
      </div>

      {isLoading && <p className="text-slate-400">Carregando agentes...</p>}

      {isError && (
        <p role="alert" className="text-red-400">
          Não foi possível carregar os agentes. Tente novamente em instantes.
        </p>
      )}

      {data && data.length === 0 && (
        <p className="text-slate-400">Nenhum agente cadastrado ainda.</p>
      )}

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
              <span className="rounded-full border border-slate-700 px-2 py-1 text-xs">
                {STATUS_LABEL[agent.status] ?? agent.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
