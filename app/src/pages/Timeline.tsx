import { CheckCircle2, CircleDot, ClipboardList, ShieldCheck, Stethoscope } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { ObservationDetail, observationTitle, PROGRESSION_LABEL } from '../components/Observation'
import { TrendChart } from '../components/TrendChart'
import { Card, cx, Empty, inputCls, IntensityBadge, PageHeader, SectionTitle } from '../components/ui'
import { daysBetween, formatDate, formatMonth } from '../lib/dates'
import { dataPointsForRegion } from '../lib/insights'
import { REGIONS, regionById } from '../lib/regions'
import { useStore } from '../lib/store'
import type { HealthObservation } from '../lib/types'

type Period = 'week' | 'month' | 'year' | 'all'
const PERIOD_DAYS: Record<Period, number> = { week: 7, month: 30, year: 365, all: 100000 }
const COLORS = ['#2f7f78', '#d49a3a', '#5a6683', '#b06f8e', '#8ea596']

interface Event {
  id: string
  date: string
  kind: 'observation' | 'follow-up' | 'consultation' | 'preventive'
  title: string
  body?: string
  intensity?: number
  observation?: HealthObservation
}

export function Timeline() {
  const { state, now } = useStore()
  const [region, setRegion] = useState('all')
  const [period, setPeriod] = useState<Period>('month')
  const [detail, setDetail] = useState<HealthObservation | null>(null)

  const events = useMemo(() => {
    const ev: Event[] = []
    const obsById = new Map(state.observations.map((o) => [o.id, o]))
    for (const o of state.observations) {
      ev.push({ id: o.id, date: o.createdAt, kind: 'observation', title: `${observationTitle(o)} · ${o.sensation.toLowerCase()}`, body: o.description, intensity: o.intensity, observation: o })
    }
    for (const f of state.followUps) {
      const o = obsById.get(f.observationId)
      if (!o || f.status !== 'completed') continue
      ev.push({ id: f.id, date: f.completedAt!, kind: 'follow-up', title: `Follow-up: ${observationTitle(o)} · ${PROGRESSION_LABEL[f.progression!].toLowerCase()}`, body: f.notes, intensity: f.intensity, observation: o })
    }
    for (const c of state.consultations) {
      ev.push({ id: c.id, date: `${c.date}T12:00:00`, kind: 'consultation', title: `Consultation · ${c.professional}`, body: c.notes, observation: obsById.get(c.observationIds[0]) })
    }
    for (const p of state.preventive) {
      if (p.status === 'completed') ev.push({ id: p.id, date: p.completedAt ?? `${p.scheduledDate}T12:00:00`, kind: 'preventive', title: `Preventive action completed · ${p.title}` })
    }
    return ev
      .filter((e) => new Date(e.date) <= now)
      .filter((e) => region === 'all' || e.observation?.regionId === region)
      .filter((e) => daysBetween(e.date, now) <= PERIOD_DAYS[period])
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [state, now, region, period])

  const groups = useMemo(() => {
    const g = new Map<string, Event[]>()
    for (const e of events) {
      const d = new Date(e.date)
      let key: string
      if (period === 'week') key = formatDate(d)
      else if (period === 'month') {
        const monday = new Date(d)
        monday.setDate(d.getDate() - ((d.getDay() + 6) % 7))
        key = `Week of ${formatDate(monday)}`
      } else key = formatMonth(d)
      g.set(key, [...(g.get(key) ?? []), e])
    }
    return [...g.entries()]
  }, [events, period])

  // Compare the selected period with the one before it.
  const comparison = useMemo(() => {
    const days = period === 'all' ? 90 : PERIOD_DAYS[period]
    const inRange = (d: string, from: number, to: number) => {
      const n = daysBetween(d, now)
      return n >= from && n < to
    }
    const pick = (from: number, to: number) => {
      const obs = state.observations.filter((o) => (region === 'all' || o.regionId === region) && inRange(o.createdAt, from, to))
      const fus = state.followUps.filter((f) => f.status === 'completed' && inRange(f.completedAt!, from, to) && (region === 'all' || state.observations.find((o) => o.id === f.observationId)?.regionId === region))
      const ints = [...obs.map((o) => o.intensity), ...fus.map((f) => f.intensity ?? 0)]
      return { obs: obs.length, fus: fus.length, avg: ints.length ? ints.reduce((a, b) => a + b, 0) / ints.length : null }
    }
    return { days, current: pick(0, days), previous: pick(days, days * 2) }
  }, [state, now, region, period])

  const chartSeries = useMemo(() => {
    const regionIds = region === 'all' ? [...new Set(state.observations.map((o) => o.regionId))] : [region]
    const ranked = regionIds
      .map((r) => ({ r, pts: dataPointsForRegion(state, r).filter((p) => new Date(p.date) <= now && daysBetween(p.date, now) <= Math.max(PERIOD_DAYS[period], 30)) }))
      .filter((x) => x.pts.length > 1)
      .sort((a, b) => b.pts.length - a.pts.length)
      .slice(0, 4)
    return ranked.map((x, i) => ({
      label: regionById(x.r).name,
      color: COLORS[i],
      points: x.pts.map((p) => ({ date: p.date, value: p.intensity, hollow: p.kind === 'follow-up' })),
    }))
  }, [state, now, region, period])

  return (
    <div>
      <PageHeader title="Health Timeline" subtitle="Everything you've recorded, in order. Your personal health memory." />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <select className={cx(inputCls, 'sm:w-56')} value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Filter by body region">
          <option value="all">All body regions</option>
          {REGIONS.filter((r) => state.observations.some((o) => o.regionId === r.id)).map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <div className="flex rounded-lg border border-line bg-surface p-1" role="tablist" aria-label="Period">
          {(['week', 'month', 'year', 'all'] as Period[]).map((p) => (
            <button key={p} role="tab" aria-selected={period === p} onClick={() => setPeriod(p)} className={cx('rounded-md px-3 py-1.5 text-[13px] font-medium capitalize', period === p ? 'bg-navy-900 text-white' : 'text-navy-500 hover:text-navy-900')}>
              {p === 'all' ? 'All time' : p}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <Card className="p-5 sm:p-6">
            <SectionTitle title="Reported discomfort" subtitle="Filled dots are new observations, hollow dots are follow-ups." />
            <div className="mt-4">
              {chartSeries.length ? (
                <TrendChart series={chartSeries} min={0} max={10} yTicks={[0, 5, 10]} height={200} ariaLabel="Reported discomfort over time by region" />
              ) : (
                <p className="py-8 text-center text-[13px] text-navy-400">Not enough entries in this period to draw a trend.</p>
              )}
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            {groups.length === 0 ? (
              <Empty icon={<ClipboardList size={28} strokeWidth={1.5} />} title="Nothing in this period" body="Try a longer period or a different region." />
            ) : (
              <div className="space-y-7">
                {groups.map(([label, evs]) => (
                  <section key={label}>
                    <h3 className="mb-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-navy-400">{label}</h3>
                    <ol className="relative space-y-1 border-l border-line pl-6">
                      {evs.map((e) => (
                        <li key={e.id} className="relative">
                          <EventIcon kind={e.kind} />
                          <button
                            onClick={() => e.observation && setDetail(e.observation)}
                            disabled={!e.observation}
                            className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors enabled:hover:bg-canvas"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-[14px] font-medium text-navy-900 first-letter:uppercase">{e.title}</p>
                              <p className="text-[12px] text-navy-400">{formatDate(e.date)}</p>
                              {e.body && <p className="mt-0.5 text-[13px] text-navy-500">{e.body}</p>}
                            </div>
                            {e.intensity !== undefined && <IntensityBadge value={e.intensity} />}
                          </button>
                        </li>
                      ))}
                    </ol>
                  </section>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          <Card className="p-5">
            <SectionTitle title="Compare periods" subtitle={`Last ${comparison.days} days vs the ${comparison.days} before`} />
            <dl className="mt-4 space-y-3 text-[14px]">
              <CompareRow label="Observations" a={comparison.current.obs} b={comparison.previous.obs} />
              <CompareRow label="Follow-ups completed" a={comparison.current.fus} b={comparison.previous.fus} />
              <CompareRow
                label="Avg. reported intensity"
                a={comparison.current.avg === null ? '—' : comparison.current.avg.toFixed(1)}
                b={comparison.previous.avg === null ? '—' : comparison.previous.avg.toFixed(1)}
              />
            </dl>
            <p className="mt-4 text-[12px] text-navy-400">Counts of what you recorded. Fewer entries doesn't necessarily mean better health.</p>
          </Card>
          <Card className="p-5">
            <SectionTitle title="Legend" />
            <ul className="mt-3 space-y-2 text-[13px] text-navy-700">
              <LegendRow icon={<CircleDot size={14} />} tone="bg-amber-100 text-amber-600" label="Observation" />
              <LegendRow icon={<CheckCircle2 size={14} />} tone="bg-teal-100 text-teal-700" label="Follow-up" />
              <LegendRow icon={<Stethoscope size={14} />} tone="bg-navy-100 text-navy-700" label="Consultation" />
              <LegendRow icon={<ShieldCheck size={14} />} tone="bg-sage-100 text-sage-600" label="Preventive action" />
            </ul>
          </Card>
        </div>
      </div>
      <ObservationDetail observation={detail} onClose={() => setDetail(null)} />
    </div>
  )
}

function EventIcon({ kind }: { kind: Event['kind'] }) {
  const m = {
    observation: { i: <CircleDot size={12} />, c: 'bg-amber-100 text-amber-600' },
    'follow-up': { i: <CheckCircle2 size={12} />, c: 'bg-teal-100 text-teal-700' },
    consultation: { i: <Stethoscope size={12} />, c: 'bg-navy-100 text-navy-700' },
    preventive: { i: <ShieldCheck size={12} />, c: 'bg-sage-100 text-sage-600' },
  }[kind]
  return <span className={cx('absolute -left-[35px] top-3 flex h-[22px] w-[22px] items-center justify-center rounded-full ring-4 ring-surface', m.c)}>{m.i}</span>
}

function CompareRow({ label, a, b }: { label: string; a: ReactNode; b: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-navy-500">{label}</dt>
      <dd className="tabular-nums">
        <span className="font-semibold text-navy-900">{a}</span>
        <span className="ml-1.5 text-[12px] text-navy-400">vs {b}</span>
      </dd>
    </div>
  )
}

function LegendRow({ icon, tone, label }: { icon: ReactNode; tone: string; label: string }) {
  return (
    <li className="flex items-center gap-2.5">
      <span className={cx('flex h-6 w-6 items-center justify-center rounded-full', tone)}>{icon}</span>
      {label}
    </li>
  )
}
