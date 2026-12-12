import { Info } from 'lucide-react'
import { useMemo, useState } from 'react'
import { snapshotFor, toCheckinScale } from '../lib/longitudinal'
import { useStore } from '../lib/store'
import { TrendChart } from './TrendChart'
import { Button, Card, cx, SectionTitle } from './ui'
import type { Granularity } from '../../longevity-engine/src/index.ts'

const LABELS = { mobility: 'Mobility', energy: 'Energy', sleepQuality: 'Sleep quality', dailyFunctioning: 'Everyday tasks', activity: 'Daily activity' }
const COLORS = { mobility: '#2f7f78', energy: '#d49a3a', sleepQuality: '#5a6683', dailyFunctioning: '#8ea596', activity: '#b06f8e' }
type Metric = keyof typeof LABELS

export function FunctionalDashboard({ onCheckin }: { onCheckin: () => void }) {
  const { state, now, snapshot } = useStore()
  const [shown, setShown] = useState<Metric[]>(['mobility', 'sleepQuality', 'energy'])
  const [granularity, setGranularity] = useState<Granularity>('weekly')
  const dashboard = useMemo(() => granularity === 'weekly' ? snapshot.dashboard : snapshotFor(state, now, granularity).dashboard,
    [granularity, snapshot, state, now])
  const active = snapshot.followUps.filter((row) => row.status === 'unresolved').length
  const completion = dashboard.followUpCompletion
  const mobility = dashboard.functionalTrends.mobility
  const sleep = dashboard.periods.findLast((period) => period.wellness.sleepQuality.average !== null)?.wellness.sleepQuality.average
  const completed = dashboard.periods.reduce((sum, period) => sum + period.preventiveEngagementCount, 0)
  const indicators = [
    { label: 'Open observations', value: active, help: 'Recorded observations awaiting a reported resolution.' },
    { label: 'Resolved observations', value: snapshot.followUps.length - active, help: 'Observations marked resolved.' },
    { label: 'Recurring concerns', value: snapshot.recurring.length, help: 'Repeated reports of the same concern in a region.' },
    { label: 'Latest period sleep', value: sleep == null ? '—' : `${toCheckinScale(sleep).toFixed(1)}/5`, help: 'Average self-reported sleep quality in the latest period with a recorded score.' },
    { label: 'Mobility change', value: mobility.change === null ? '—' : mobility.trend === 'unchanged' ? 'Stable' : mobility.change > 0 ? 'Higher' : 'Lower', help: 'Earliest and latest periods with recorded mobility.' },
    { label: 'Follow-up completion', value: completion.completionRate === null ? '—' : `${Math.round(completion.completionRate * 100)}%`, help: 'Recorded completions among completed and due reminders.' },
    { label: 'Preventive actions completed', value: completed, help: 'Completed actions with a recorded completion date.' },
  ]
  const series = shown.map((metric) => ({
    label: LABELS[metric], color: COLORS[metric],
    points: metric === 'activity'
      ? state.checkins.filter((row) => Date.parse(row.createdAt) <= now.getTime()).map((row) => ({ date: row.createdAt, value: row.activity }))
      : dashboard.periods.map((period) => ({
          date: period.periodStart,
          value: period.wellness[metric].average === null ? null : toCheckinScale(period.wellness[metric].average!),
        })),
  }))

  return (
    <Card className="p-5 sm:p-6">
      <SectionTitle
        eyebrow="Longevity"
        title="Functional health"
        subtitle="Compare the ratings you recorded over time."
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
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 border-t border-line pt-5">
        <label className="mb-3 flex items-center gap-2 text-[13px] text-navy-700">
          Group by
          <select aria-label="Chart period" value={granularity} onChange={(event) => setGranularity(event.target.value as Granularity)} className="rounded-lg border border-line bg-surface px-2 py-1">
            <option value="weekly">Week</option>
            <option value="monthly">Month</option>
            <option value="yearly">Year</option>
          </select>
        </label>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {(Object.keys(LABELS) as Metric[]).map((k) => (
            <button
              key={k}
              onClick={() => setShown((s) => (s.includes(k) ? (s.length > 1 ? s.filter((x) => x !== k) : s) : [...s, k]))}
              aria-pressed={shown.includes(k)}
              className={cx('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium', shown.includes(k) ? 'border-line-strong bg-surface text-navy-900' : 'border-transparent text-navy-400 hover:text-navy-700')}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: shown.includes(k) ? COLORS[k] : '#d6d2c8' }} />
              {LABELS[k]}
            </button>
          ))}
        </div>
        <TrendChart series={series} min={1} max={5} height={190} yTicks={[1, 3, 5]} ariaLabel="Self-reported functional health over time" hideLegend />
        {dashboard.periods.length > 0 && (
          <details className="mt-4 text-[13px] text-navy-600">
            <summary className="cursor-pointer">Observation frequency by period</summary>
            <ul className="mt-2 space-y-1">
              {dashboard.periods.slice(-12).map((period) => <li key={period.periodStart}>{period.periodStart} · {period.observationCount} observations · {period.checkInCount} responses</li>)}
            </ul>
          </details>
        )}
      </div>
    </Card>
  )
}
