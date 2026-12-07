import { apiClient } from '../lib/apiClient'

export interface MetricsResult {
  from: string
  to: string
  counts: Record<string, number>
}

function toQuery(from: Date, to: Date): string {
  const params = new URLSearchParams({ from: from.toISOString(), to: to.toISOString() })
  return params.toString()
}

export function getAgentMetrics(agentId: string, from: Date, to: Date): Promise<MetricsResult> {
  return apiClient.get<MetricsResult>(`/v1/agents/${agentId}/metrics?${toQuery(from, to)}`)
}

export function getTenantMetrics(from: Date, to: Date): Promise<MetricsResult> {
  return apiClient.get<MetricsResult>(`/v1/tenants/me/metrics?${toQuery(from, to)}`)
}
