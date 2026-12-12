import { useId } from 'react'
import { formatShort } from '../lib/dates'

export interface Series {
  label: string
  color: string
  points: Array<{ date: string; value: number | null; hollow?: boolean }>
}

interface Props {
  series: Series[]
  min: number
  max: number
  height?: number
  yTicks?: number[]
  yLabel?: (v: number) => string
  ariaLabel: string
  hideLegend?: boolean
}

/** Lightweight, dependency-free time series chart. */
export function TrendChart({ series, min, max, height = 180, yTicks, yLabel = String, ariaLabel, hideLegend }: Props) {
  const gid = useId()
  const W = 600
  const H = height
  const pad = { l: 28, r: 12, t: 12, b: 24 }
  const all = series.flatMap((s) => s.points.map((p) => new Date(p.date).getTime()))
  if (!all.length || !series.some((row) => row.points.some((point) => point.value !== null))) return <p className="py-8 text-center text-[13px] text-navy-400">Not enough data yet.</p>
  const t0 = Math.min(...all)
  const t1 = Math.max(...all)
  const span = t1 - t0 || 1
  const x = (d: string) => pad.l + ((new Date(d).getTime() - t0) / span) * (W - pad.l - pad.r)
  const y = (v: number) => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b)
  const ticks = yTicks ?? [min, (min + max) / 2, max]
  const xTicks = t0 === t1 ? [t0] : [t0, t0 + span / 2, t1]

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={ariaLabel}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#e7e4dd" strokeDasharray={t === min ? undefined : '3 4'} />
            <text x={pad.l - 8} y={y(t) + 3.5} textAnchor="end" fontSize="10" fill="#7d879f">
              {yLabel(t)}
            </text>
          </g>
        ))}
        {xTicks.map((t, i) => (
          <text key={i} x={x(new Date(t).toISOString())} y={H - 6} textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'} fontSize="10" fill="#7d879f">
            {formatShort(new Date(t))}
          </text>
        ))}
        {series.map((s, si) => {
          const pts = [...s.points].sort((a, b) => a.date.localeCompare(b.date))
          const values = pts.filter((point) => point.value !== null)
          if (!values.length) return null
          const d = pts.map((p, i) => p.value === null ? '' :
            `${i === 0 || pts[i - 1].value === null ? 'M' : 'L'}${x(p.date).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')
          const area = `${d} L${x(values.at(-1)!.date).toFixed(1)},${y(min)} L${x(values[0].date).toFixed(1)},${y(min)} Z`
          return (
            <g key={s.label}>
              {series.length === 1 && values.length === pts.length && pts.length > 1 && (
                <>
                  <defs>
                    <linearGradient id={`${gid}-${si}`} x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor={s.color} stopOpacity="0.16" />
                      <stop offset="100%" stopColor={s.color} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d={area} fill={`url(#${gid}-${si})`} />
                </>
              )}
              <path d={d} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              {values.map((p, i) => (
                <circle key={i} cx={x(p.date)} cy={y(p.value!)} r="3.5" fill={p.hollow ? '#fff' : s.color} stroke={s.color} strokeWidth="1.5" vectorEffect="non-scaling-stroke">
                  <title>{`${s.label}: ${p.value} · ${formatShort(p.date)}`}</title>
                </circle>
              ))}
            </g>
          )
        })}
      </svg>
      {series.length > 1 && !hideLegend && (
        <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-navy-500">
          {series.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  )
}
