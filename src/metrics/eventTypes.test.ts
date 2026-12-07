import { describe, expect, it } from 'vitest'
import { buildEventCountSeries, EVENT_TYPE_LABEL, EVENT_TYPE_ORDER } from './eventTypes'

describe('buildEventCountSeries', () => {
  it('zero-fills known event types missing from a sparse counts map', () => {
    const series = buildEventCountSeries({ 'lead.qualified': 3 })

    expect(series).toHaveLength(EVENT_TYPE_ORDER.length)
    expect(series.find((point) => point.type === 'lead.qualified')?.count).toBe(3)
    expect(series.find((point) => point.type === 'kb.miss')?.count).toBe(0)
  })

  it('uses the pt-BR label for known types', () => {
    const series = buildEventCountSeries({})

    expect(series.find((point) => point.type === 'conversation.closed')?.label).toBe(
      EVENT_TYPE_LABEL['conversation.closed'],
    )
  })

  it('appends unknown event types after the known catalog, labeled by their raw type', () => {
    const series = buildEventCountSeries({ 'lead.qualified': 1, 'future.event': 5 })

    expect(series.at(-1)).toEqual({ type: 'future.event', label: 'future.event', count: 5 })
  })
})
