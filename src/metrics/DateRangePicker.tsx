import { useState } from 'react'
import {
  endOfDayUtc,
  fromDateInputValue,
  lastNDays,
  startOfDayUtc,
  toDateInputValue,
  type DateRange,
} from './dateRange'

const PRESETS = [
  { label: 'Últimos 7 dias', days: 7 },
  { label: 'Últimos 30 dias', days: 30 },
  { label: 'Últimos 90 dias', days: 90 },
]

function isPresetActive(range: DateRange, days: number): boolean {
  const preset = lastNDays(days)
  return (
    range.from.getTime() === preset.from.getTime() && range.to.getTime() === preset.to.getTime()
  )
}

export function DateRangePicker({
  value,
  onChange,
}: {
  value: DateRange
  onChange: (range: DateRange) => void
}) {
  const [customOpen, setCustomOpen] = useState(false)

  return (
    <div className="flex flex-wrap items-center gap-2">
      {PRESETS.map((preset) => {
        const active = isPresetActive(value, preset.days)
        return (
          <button
            key={preset.days}
            type="button"
            onClick={() => onChange(lastNDays(preset.days))}
            aria-pressed={active}
            className={`rounded-md border px-3 py-1.5 text-sm font-medium transition ${
              active
                ? 'border-sky-600 bg-sky-600/20 text-sky-300'
                : 'border-slate-700 text-slate-300 hover:border-slate-600'
            }`}
          >
            {preset.label}
          </button>
        )
      })}

      <button
        type="button"
        onClick={() => setCustomOpen((open) => !open)}
        className="text-sm text-slate-400 underline hover:text-slate-300"
      >
        Período customizado
      </button>

      {customOpen && (
        <div className="flex items-center gap-2 border-l border-slate-800 pl-3">
          <label className="flex items-center gap-1 text-sm text-slate-400">
            De
            <input
              type="date"
              value={toDateInputValue(value.from)}
              onChange={(event) =>
                onChange({
                  from: startOfDayUtc(fromDateInputValue(event.target.value)),
                  to: value.to,
                })
              }
              className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-slate-100"
            />
          </label>
          <label className="flex items-center gap-1 text-sm text-slate-400">
            Até
            <input
              type="date"
              value={toDateInputValue(value.to)}
              onChange={(event) =>
                onChange({
                  from: value.from,
                  to: endOfDayUtc(fromDateInputValue(event.target.value)),
                })
              }
              className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-slate-100"
            />
          </label>
        </div>
      )}
    </div>
  )
}
