import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { listAgents } from '../agents/agentsApi'
import { DateRangePicker } from '../metrics/DateRangePicker'
import { lastNDays, type DateRange } from '../metrics/dateRange'
import { EventCountsChart } from '../metrics/EventCountsChart'
import { getAgentMetrics, getTenantMetrics } from '../metrics/metricsApi'
import { ErrorMessage } from '../components/ErrorMessage'
import { LoadingMessage } from '../components/LoadingMessage'
import { getErrorMessage } from '../lib/errorMessage'

const ALL_AGENTS = 'all'

export function MetricsPage() {
  const [range, setRange] = useState<DateRange>(() => lastNDays(7))
  const [selectedAgentId, setSelectedAgentId] = useState<string>(ALL_AGENTS)

  const agentsQuery = useQuery({ queryKey: ['agents'], queryFn: listAgents })

  const metricsQuery = useQuery({
    queryKey: ['metrics', selectedAgentId, range.from.toISOString(), range.to.toISOString()],
    queryFn: () =>
      selectedAgentId === ALL_AGENTS
        ? getTenantMetrics(range.from, range.to)
        : getAgentMetrics(selectedAgentId, range.from, range.to),
    placeholderData: keepPreviousData,
  })

  return (
    <main className="mx-auto max-w-3xl px-6 py-8 text-slate-100">
      <h1 className="mb-6 text-2xl font-semibold">Métricas</h1>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <DateRangePicker value={range} onChange={setRange} />

        <label className="flex items-center gap-2 text-sm text-slate-400">
          Agente
          <select
            value={selectedAgentId}
            onChange={(event) => setSelectedAgentId(event.target.value)}
            className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-slate-100"
          >
            <option value={ALL_AGENTS}>Todos os agentes</option>
            {agentsQuery.data?.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {metricsQuery.isLoading && <LoadingMessage>Carregando métricas...</LoadingMessage>}

      {metricsQuery.isError && (
        <ErrorMessage>
          {getErrorMessage(metricsQuery.error, {
            fallback: 'Não foi possível carregar as métricas. Tente novamente em instantes.',
          })}
        </ErrorMessage>
      )}

      {metricsQuery.data && (
        <div
          className={`rounded-lg border border-slate-800 bg-slate-900 p-4 transition-opacity ${
            metricsQuery.isFetching ? 'opacity-60' : ''
          }`}
        >
          <h2 className="mb-4 text-sm font-medium text-slate-400">
            {selectedAgentId === ALL_AGENTS
              ? 'Eventos por tipo — todos os agentes'
              : 'Eventos por tipo — ' +
                (agentsQuery.data?.find((a) => a.id === selectedAgentId)?.name ?? '')}
          </h2>
          <EventCountsChart counts={metricsQuery.data.counts} />
        </div>
      )}
    </main>
  )
}
