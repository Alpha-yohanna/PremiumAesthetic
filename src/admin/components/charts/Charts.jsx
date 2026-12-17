import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CHART_COLORS } from '../../config/constants'
import { formatNaira, formatNairaCompact, formatNumber } from '../../lib/format'

const axisProps = {
  tickLine: false,
  axisLine: false,
  tick: { fill: CHART_COLORS.axis, fontSize: 11, fontFamily: 'Manrope, system-ui, sans-serif' },
}

function TooltipCard({ active, payload, label, rows }) {
  if (!active || !payload?.length) return null
  const datum = payload[0].payload
  return (
    <div className="min-w-44 rounded-xl border border-hairline bg-white/95 px-3.5 py-2.5 text-[0.78rem] shadow-[0_12px_32px_-12px_rgba(42,44,41,0.3)] backdrop-blur">
      <p className="mb-1.5 font-semibold text-ink">{datum.tooltipLabel ?? label}</p>
      {rows.map((r) => (
        <div key={r.key} className="flex items-center justify-between gap-5 py-0.5">
          <span className="flex items-center gap-2 text-stone">
            <span className={`h-0.5 w-3 rounded-full ${r.dashed ? 'opacity-70' : ''}`} style={{ background: r.color }} aria-hidden="true" />
            {r.label}
          </span>
          <span className="font-semibold tabular-nums text-ink">{r.format(datum[r.key])}</span>
        </div>
      ))}
    </div>
  )
}

/** Visually hidden data table so screen-reader users get the numbers too. */
function SrTable({ caption, data, columns }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c.key}>{c.label}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((d, i) => (
          <tr key={i}>
            {columns.map((c) => (
              <td key={c.key}>{c.format ? c.format(d[c.key]) : d[c.key]}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function Legend({ items }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.75rem] text-stone">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span
            className="inline-block h-0.5 w-4 rounded-full"
            style={i.dashed ? { backgroundImage: `linear-gradient(90deg, ${i.color} 55%, transparent 45%)`, backgroundSize: '6px 2px' } : { background: i.color }}
            aria-hidden="true"
          />
          {i.label}
        </li>
      ))}
    </ul>
  )
}

const tickEvery = (n) => Math.max(0, Math.ceil(n / 8) - 1)

/** Revenue over time with the previous period as a dashed comparison. */
export function RevenueChart({ data, height = 300, showPrevious = true, caption = 'Revenue over time' }) {
  const rows = [
    { key: 'revenue', label: 'Revenue', color: CHART_COLORS.primary, format: formatNaira },
    ...(showPrevious ? [{ key: 'previousRevenue', label: 'Previous period', color: CHART_COLORS.reference, format: formatNaira, dashed: true }] : []),
  ]
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity={0.22} />
              <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
          <XAxis dataKey="label" {...axisProps} interval={tickEvery(data.length)} tickMargin={10} minTickGap={8} />
          <YAxis {...axisProps} width={56} tickFormatter={formatNairaCompact} />
          <Tooltip cursor={{ stroke: CHART_COLORS.axis, strokeWidth: 1, strokeDasharray: '3 3' }} content={<TooltipCard rows={rows} />} />
          {showPrevious && <Line type="monotone" dataKey="previousRevenue" stroke={CHART_COLORS.reference} strokeWidth={1.5} strokeDasharray="4 4" dot={false} activeDot={false} isAnimationActive={false} />}
          <Area
            type="monotone"
            dataKey="revenue"
            stroke={CHART_COLORS.primary}
            strokeWidth={2}
            fill="url(#revFill)"
            activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2, fill: CHART_COLORS.primary }}
            animationDuration={700}
          />
        </AreaChart>
      </ResponsiveContainer>
      <SrTable caption={caption} data={data} columns={[{ key: 'label', label: 'Period' }, ...rows.map((r) => ({ key: r.key, label: r.label, format: r.format }))]} />
    </div>
  )
}

/** Single-series vertical bars (orders, units, new customers…). */
export function BarSeriesChart({ data, dataKey, label, color = CHART_COLORS.secondary, format = formatNumber, height = 260, caption }) {
  const rows = [{ key: dataKey, label, color, format }]
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
          <XAxis dataKey="label" {...axisProps} interval={tickEvery(data.length)} tickMargin={10} />
          <YAxis {...axisProps} width={40} allowDecimals={false} tickFormatter={format === formatNaira ? formatNairaCompact : undefined} />
          <Tooltip cursor={{ fill: '#f3eee4', opacity: 0.7 }} content={<TooltipCard rows={rows} />} />
          <Bar dataKey={dataKey} fill={color} radius={[4, 4, 0, 0]} maxBarSize={28} animationDuration={600} />
        </BarChart>
      </ResponsiveContainer>
      <SrTable caption={caption ?? label} data={data} columns={[{ key: 'label', label: 'Period' }, { key: dataKey, label, format }]} />
    </div>
  )
}

/** Horizontal ranked bars (category revenue, product performance). */
export function RankedBarChart({ data, dataKey, nameKey = 'name', format = formatNaira, color = CHART_COLORS.primary, height, caption }) {
  const h = height ?? Math.max(160, data.length * 38 + 16)
  const rows = [{ key: dataKey, label: 'Value', color, format }]
  return (
    <div style={{ height: h }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid horizontal={false} stroke={CHART_COLORS.grid} />
          <XAxis type="number" {...axisProps} tickFormatter={format === formatNaira ? formatNairaCompact : undefined} />
          <YAxis type="category" dataKey={nameKey} {...axisProps} width={128} tick={{ ...axisProps.tick, fill: '#2a2c29', fontSize: 12 }} />
          <Tooltip cursor={{ fill: '#f3eee4', opacity: 0.7 }} content={<TooltipCard rows={rows} />} />
          <Bar dataKey={dataKey} radius={[0, 4, 4, 0]} maxBarSize={22} animationDuration={600}>
            {data.map((d, i) => (
              <Cell key={i} fill={color} fillOpacity={1 - Math.min(i, 6) * 0.09} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <SrTable caption={caption ?? 'Ranking'} data={data} columns={[{ key: nameKey, label: 'Name' }, { key: dataKey, label: 'Value', format }]} />
    </div>
  )
}

/** Cumulative line (e.g. total customers). */
export function GrowthLineChart({ data, dataKey, label, extraKey, extraLabel, color = CHART_COLORS.tertiary, height = 260, caption }) {
  const rows = [{ key: dataKey, label, color, format: formatNumber }, ...(extraKey ? [{ key: extraKey, label: extraLabel, color: CHART_COLORS.reference, format: formatNumber }] : [])]
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
          <XAxis dataKey="label" {...axisProps} interval={tickEvery(data.length)} tickMargin={10} />
          <YAxis {...axisProps} width={40} allowDecimals={false} domain={['dataMin - 2', 'auto']} />
          <Tooltip cursor={{ stroke: CHART_COLORS.axis, strokeWidth: 1, strokeDasharray: '3 3' }} content={<TooltipCard rows={rows} />} />
          <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2, fill: color }} animationDuration={700} />
        </LineChart>
      </ResponsiveContainer>
      <SrTable caption={caption ?? label} data={data} columns={[{ key: 'label', label: 'Period' }, ...rows.map((r) => ({ key: r.key, label: r.label, format: r.format }))]} />
    </div>
  )
}
