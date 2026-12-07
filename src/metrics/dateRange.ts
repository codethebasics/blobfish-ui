export interface DateRange {
  from: Date
  to: Date
}

/** UTC, de proposito - casa com Instant do backend, sem depender do fuso do navegador. */
export function startOfDayUtc(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0, 0),
  )
}

export function endOfDayUtc(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999),
  )
}

export function lastNDays(n: number): DateRange {
  const to = endOfDayUtc(new Date())
  const from = startOfDayUtc(new Date(Date.now() - (n - 1) * 24 * 60 * 60 * 1000))
  return { from, to }
}

export function toDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function fromDateInputValue(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`)
}
