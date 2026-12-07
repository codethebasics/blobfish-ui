import type { AgentStatus } from './agentsApi'

export const AGENT_STATUS_LABEL: Record<AgentStatus, string> = {
  PENDING: 'Pendente',
  CONNECTED: 'Conectado',
  FAILED: 'Falhou',
}

export const AGENT_STATUS_BADGE_CLASS: Record<AgentStatus, string> = {
  PENDING: 'border-amber-700 text-amber-400',
  CONNECTED: 'border-emerald-700 text-emerald-400',
  FAILED: 'border-red-700 text-red-400',
}
