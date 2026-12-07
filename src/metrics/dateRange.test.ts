import { describe, expect, it } from 'vitest'
import {
  endOfDayUtc,
  fromDateInputValue,
  lastNDays,
  startOfDayUtc,
  toDateInputValue,
} from './dateRange'

describe('dateRange', () => {
  it('startOfDayUtc/endOfDayUtc bracket the whole UTC day', () => {
    const date = new Date('2026-12-07T15:42:00Z')

    expect(startOfDayUtc(date).toISOString()).toBe('2026-12-07T00:00:00.000Z')
    expect(endOfDayUtc(date).toISOString()).toBe('2026-12-07T23:59:59.999Z')
  })

  it('lastNDays(7) spans exactly 7 whole days, including today', () => {
    const range = lastNDays(7)
    const spanMs = range.to.getTime() - range.from.getTime()

    expect(range.to.toISOString()).toBe(endOfDayUtc(new Date()).toISOString())
    expect(spanMs).toBeCloseTo(7 * 24 * 60 * 60 * 1000 - 1, -2)
  })

  it('round-trips through the <input type="date"> format', () => {
    const value = toDateInputValue(new Date('2026-01-05T23:59:59.999Z'))

    expect(value).toBe('2026-01-05')
    expect(fromDateInputValue(value).toISOString()).toBe('2026-01-05T00:00:00.000Z')
  })
})
