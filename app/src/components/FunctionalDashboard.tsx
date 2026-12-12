import { ArrowDownRight, ArrowRight, ArrowUpRight, Info } from 'lucide-react'
import { useMemo, useState } from 'react'
import { daysBetween } from '../lib/dates'
import { functionalTrend } from '../lib/insights'
import { useStore } from '../lib/store'
import { TrendChart } from './TrendChart'
import { Button, Card, cx, SectionTitle } from './ui'

const SERIES_COLORS: Record<string, string> = {
  mobility: '#2f7f78',
  energy: '#d49a3a',
  sleepQuality: '#5a6683',
  dailyFunctioning: '#8ea596',
  activity: '#b06f8e',
}
const LABELS: Record<string, string> = { mobility: 'Mobility', energy: 'Energy', sleepQuality: 'Sleep quality', dailyFunctioning: 'Everyday tasks', activity: 'Daily activity' }

export function FunctionalDashboard({ onCheckin }: { onCheckin: () => void }) {
  const { state, now } = useStore()
  const [shown, setShown] = useState<string[]>(['mobility', 'sleepQuality', 'energy'])
  const trends = useMemo(() => functionalTrend(state), [state])

  const active = state.observations.filter((o) => o.status !== 'resolved').length
  const resolvedMonth = state.observations.filter((o) => o.status === 'resolved' && daysBetween(o.updatedAt, now) <= 30).length
  const fus = state.followUps.filter((f) => new Date(f.scheduledAt) <= now)
  const fuDone = fus.filter((f) => f.status === 'completed').length
  const recent = [...state.checkins].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4)
  const avgSleep = recent.length ? recent.reduce((a, c) => a + c.sleepQuality, 0) / recent.length : null
  const mobility = trends.find((t) => t.key === 'mobility')!
  const upcoming = state.preventive.filter((p) => p.status === 'planned' && daysBetween(now, p.scheduledDate) >= 0 && daysBetween(now, p.scheduledDate) <= 60).length

  const indicators = [
    { label: 'Active observations', value: String(active), help: 'Observations you have not marked resolved.' },
    { label: 'Resolved in last 30 days', value: String(resolvedMonth), help: 'Observations you marked resolved recently.' },
    { label: 'Avg. sleep quality', value: avgSleep ? `${avgSleep.toFixed(1)}/5` : '—', help: 'Average of your last four check-ins (self-reported).' },
    { label: 'Mobility', value: mobility.direction === 'unknown' ? '—' : mobility.direction === 'stable' ? 'Stable' : mobility.direction === 'down' ? 'Lower' : 'Higher', trend: mobility.direction, help: 'Last three check-ins compared with the three before.' },
    { label: 'Follow-ups completed', value: `${fuDone}/${fus.length}`, help: 'Follow-ups completed out of those that have come due.' },
    { label: 'Upcoming preventive', value: String(upcoming), help: 'Planned preventive actions in the next 60 days.' },
  ]

  const series = shown.map((k) => ({
    label: LABELS[k],
    color: SERIES_COLORS[k],
    points: state.checkins.map((c) => ({ date: c.createdAt, value: c[k as keyof typeof c] as number })),
  }))

  return (
    <Card className="p-5 sm:p-6">
      <SectionTitle
        eyebrow="Longevity"
        title="Functional health"
        subtitle="Self-reported indicators. No combined score: each one means exactly what it says."
        action={
          <Button size="sm" variant="soft" onClick={onCheckin}>
            Weekly check-in
          </Button>
        }
      />
      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
        {indicators.map((i) => (
          <div key={i.label} className="min-w-0" title={i.help}>
            <p className="flex items-center gap-1 text-[12px] font-medium text-navy-500">
              {i.label}
              <Info size={11} className="text-navy-300" aria-label={i.help} />
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-[22px] font-semibold tracking-tight tabular-nums">
              {i.value}
              {i.trend === 'down' && <ArrowDownRight size={18} className="text-amber-600" />}
              {i.trend === 'up' && <ArrowUpRight size={18} className="text-teal-600" />}
              {i.trend === 'stable' && <ArrowRight size={18} className="text-navy-300" />}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 border-t border-line pt-5">
        <div className="mb-3 flex flex-wrap gap-1.5">
          {Object.keys(LABELS).map((k) => (
            <button
              key={k}
              onClick={() => setShown((s) => (s.includes(k) ? (s.length > 1 ? s.filter((x) => x !== k) : s) : [...s, k]))}
              aria-pressed={shown.includes(k)}
              className={cx('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium', shown.includes(k) ? 'border-line-strong bg-surface text-navy-900' : 'border-transparent text-navy-400 hover:text-navy-700')}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: shown.includes(k) ? SERIES_COLORS[k] : '#d6d2c8' }} />
              {LABELS[k]}
            </button>
          ))}
        </div>
        <TrendChart series={series} min={1} max={5} height={190} yTicks={[1, 3, 5]} ariaLabel="Self-reported functional health over time" hideLegend />
      </div>
    </Card>
  )
}
