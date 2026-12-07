/** Catalogo de eventos que a Bailey emite hoje (ARCHITECTURE.md do blobfish-api, secao 5). */
export const EVENT_TYPE_ORDER = [
  'lead.qualified',
  'conversation.closed',
  'handoff.requested',
  'handoff.released',
  'kb.miss',
  'reply.generated',
] as const

export const EVENT_TYPE_LABEL: Record<string, string> = {
  'lead.qualified': 'Leads qualificados',
  'conversation.closed': 'Atendimentos concluídos',
  'handoff.requested': 'Transbordos abertos',
  'handoff.released': 'Transbordos encerrados',
  'kb.miss': 'Perguntas sem resposta',
  'reply.generated': 'Respostas geradas',
}

export interface EventCountPoint {
  type: string
  label: string
  count: number
}

/**
 * counts do backend e esparso (so tem chave pros tipos que ocorreram no
 * periodo) - zera os tipos conhecidos que faltam pra manter o eixo estavel
 * entre periodos/agentes, e anexa tipos desconhecidos no fim (futuro-prova
 * caso a Bailey emita um evento novo que o catalogo acima ainda nao tem).
 */
export function buildEventCountSeries(counts: Record<string, number>): EventCountPoint[] {
  const known: EventCountPoint[] = EVENT_TYPE_ORDER.map((type) => ({
    type,
    label: EVENT_TYPE_LABEL[type],
    count: counts[type] ?? 0,
  }))

  const knownTypes = new Set<string>(EVENT_TYPE_ORDER)
  const extra: EventCountPoint[] = Object.keys(counts)
    .filter((type) => !knownTypes.has(type))
    .map((type) => ({ type, label: type, count: counts[type] }))

  return [...known, ...extra]
}
