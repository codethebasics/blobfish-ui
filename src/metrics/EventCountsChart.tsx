import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { TooltipContentProps } from 'recharts'
import { buildEventCountSeries, type EventCountPoint } from './eventTypes'

// Slot 1 (azul) da paleta categorica validada da skill dataviz, passo dark -
// contraste >=4.9:1 contra bg-slate-900/950 (checado com validate_palette.js).
// Serie unica, nominal (a ordem das barras nao e um ranking) -> mesmo hue em
// todas as barras, sem legenda (color-formula.md: "nominal categorical" com
// 1 serie so usa o slot-1, o titulo ja diz o que esta plotado).
const BAR_COLOR = '#3987e5'

function ChartTooltip({ active, payload }: TooltipContentProps) {
  if (!active || !payload?.length) {
    return null
  }
  const point = payload[0].payload as EventCountPoint
  return (
    <div className="rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm shadow-lg">
      <p className="font-semibold text-slate-100 tabular-nums">
        {point.count.toLocaleString('pt-BR')}
      </p>
      <p className="text-slate-400">{point.label}</p>
    </div>
  )
}

export function EventCountsChart({ counts }: { counts: Record<string, number> }) {
  const data = buildEventCountSeries(counts)
  const total = data.reduce((sum, point) => sum + point.count, 0)

  if (total === 0) {
    return <p className="text-slate-400">Nenhuma atividade registrada nesse período.</p>
  }

  return (
    <div className="space-y-3">
      <div className="h-72 w-full">
        <ResponsiveContainer>
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 8, right: 16, bottom: 8, left: 8 }}
          >
            <CartesianGrid horizontal={false} stroke="#1e293b" />
            <XAxis
              type="number"
              allowDecimals={false}
              stroke="#334155"
              tick={{ fill: '#94a3b8', fontSize: 12 }}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={168}
              stroke="#334155"
              tick={{ fill: '#94a3b8', fontSize: 12 }}
            />
            <Tooltip content={ChartTooltip} cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }} />
            <Bar dataKey="count" fill={BAR_COLOR} radius={[0, 4, 4, 0]} barSize={20} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <details>
        <summary className="cursor-pointer text-sm text-slate-400 hover:text-slate-300">
          Ver dados em tabela
        </summary>
        <table className="mt-2 w-full text-sm">
          <thead>
            <tr className="border-b border-slate-800 text-left text-slate-400">
              <th className="py-1 font-medium">Tipo de evento</th>
              <th className="py-1 text-right font-medium">Contagem</th>
            </tr>
          </thead>
          <tbody>
            {data.map((point) => (
              <tr key={point.type} className="border-b border-slate-800/60">
                <td className="py-1 text-slate-200">{point.label}</td>
                <td className="py-1 text-right text-slate-200 tabular-nums">
                  {point.count.toLocaleString('pt-BR')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
