import { Plus, Printer, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { IMPACT_LABEL, PROGRESSION_LABEL } from '../components/Observation'
import { SummaryCard } from '../components/SummaryCard'
import { Button, Card, Chip, inputCls, PageHeader, SectionTitle } from '../components/ui'
import { daysBetween, formatDate } from '../lib/dates'
import { discomfortText, reportFor, snapshotFor, toCheckinScale } from '../lib/longitudinal'
import { REGIONS, regionById, sideLabel } from '../lib/regions'
import { useStore } from '../lib/store'

const RANGES = [
  { days: 90, label: '3 months' },
  { days: 180, label: '6 months' },
  { days: 365, label: '12 months' },
  { days: 100000, label: 'All time' },
]

export function Reports() {
  const { state, mappedObservations, dispatch } = useStore()
  const usedRegions = REGIONS.filter((r) => mappedObservations.some((o) => o.regionId === r.id))
  const [range, setRange] = useState(90)
  const [regions, setRegions] = useState<string[]>(() => {
    const flagged = [...new Set(mappedObservations.filter((row) => row.status !== 'resolved').map((row) => row.regionId))]
    return flagged.length ? flagged : usedRegions.map((r) => r.id)
  })
  const [newQ, setNewQ] = useState('')

  const suggested = usedRegions.length && !state.reportQuestions.includes('What details would be useful to record next?')
    ? ['What details would be useful to record next?'] : []
  const addQ = (q: string) => q.trim() && dispatch({ type: 'SET_QUESTIONS', questions: [...state.reportQuestions, q.trim()] })

  return (
    <div>
      <div className="no-print">
        <PageHeader
          title="Reports"
          subtitle="A structured summary of what you've recorded, ready to share at your next consultation."
          action={
            <Button variant="primary" onClick={() => window.print()} disabled={regions.length === 0}>
              <Printer size={16} /> Print / save as PDF
            </Button>
          }
        />

        <div className="mb-6 grid gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <SectionTitle title="Include" />
            <p className="mb-2 mt-4 text-[13px] font-medium text-navy-700">Body regions</p>
            <div className="flex flex-wrap gap-2">
              {usedRegions.map((r) => (
                <Chip key={r.id} selected={regions.includes(r.id)} onClick={() => setRegions((x) => (x.includes(r.id) ? x.filter((y) => y !== r.id) : [...x, r.id]))}>
                  {r.name}
                </Chip>
              ))}
              {usedRegions.length === 0 && <p className="text-[13px] text-navy-500">No observations yet.</p>}
            </div>
            <p className="mb-2 mt-5 text-[13px] font-medium text-navy-700">Period</p>
            <div className="flex flex-wrap gap-2">
              {RANGES.map((r) => (
                <Chip key={r.days} selected={range === r.days} onClick={() => setRange(r.days)}>
                  {r.label}
                </Chip>
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <SectionTitle title="Questions for your consultation" />
            <ul className="mt-3 space-y-1.5">
              {state.reportQuestions.map((q, i) => (
                <li key={i} className="flex items-start gap-2 rounded-lg bg-canvas px-3 py-2 text-[14px]">
                  <span className="flex-1">{q}</span>
                  <button onClick={() => dispatch({ type: 'SET_QUESTIONS', questions: state.reportQuestions.filter((_, j) => j !== i) })} className="text-navy-300 hover:text-navy-700" aria-label="Remove question">
                    <X size={15} />
                  </button>
                </li>
              ))}
            </ul>
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                addQ(newQ)
                setNewQ('')
              }}
            >
              <input className={inputCls} value={newQ} onChange={(e) => setNewQ(e.target.value)} placeholder="Add your own question" />
              <Button type="submit" disabled={!newQ.trim()}>
                <Plus size={16} />
              </Button>
            </form>
            {suggested.length > 0 && (
              <div className="mt-4">
                <p className="mb-1.5 text-[12px] font-medium text-navy-500">Question starter</p>
                {suggested.map((q) => (
                  <button key={q} onClick={() => addQ(q)} className="mb-1.5 block w-full rounded-lg border border-dashed border-line-strong px-3 py-2 text-left text-[13px] text-navy-700 hover:border-teal-500 hover:bg-teal-50">
                    + {q}
                  </button>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="mb-6">
          <SummaryCard full />
        </div>

        <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-navy-400">Report preview</p>
      </div>

      <ReportSheet regions={regions} range={range} />
    </div>
  )
}

function ReportSheet({ regions, range }: { regions: string[]; range: number }) {
  const { state, now } = useStore()
  const report = useMemo(() => reportFor(state, now, regions, range), [state, now, regions, range])
  const inRange = (d: string) => Date.parse(d) <= now.getTime() && daysBetween(d, now) <= range
  const functioning = useMemo(() => snapshotFor({
    ...state, observations: [], followUps: [], preventive: [],
    checkins: state.checkins.filter((row) => {
      const elapsed = now.getTime() - Date.parse(row.createdAt)
      return elapsed >= 0 && elapsed <= range * 86_400_000
    }),
  }, now).dashboard.functionalTrends, [state, now, range])
  const byId = new Map(state.observations.map((row) => [row.id, row]))
  const byFollowUp = new Map(state.followUps.map((row) => [row.id, row]))
  const rangeLabel = RANGES.find((r) => r.days === range)!.label

  return (
    <article className="print-sheet mx-auto max-w-3xl rounded-2xl border border-line bg-surface p-6 text-navy-900 shadow-soft sm:p-10">
      <header className="flex items-start justify-between gap-4 border-b border-navy-900 pb-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-navy-500">SIGNAL · Consultation summary</p>
          <h2 className="mt-1 text-[22px] font-semibold tracking-tight">Patient-reported health history</h2>
          <p className="mt-1 text-[13px] text-navy-500">
            {state.profile.displayName || 'Name not set'} · Period: {rangeLabel} · Generated {formatDate(now)}
          </p>
        </div>
        <svg width="34" height="34" viewBox="0 0 28 28" aria-hidden>
          <rect width="28" height="28" rx="8" fill="#14213d" />
          <path d="M5 15h4l2.5-6 4 11 2.5-5H23" fill="none" stroke="#8fcbc3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </header>

      <div className="mt-4 rounded-lg border border-line bg-canvas p-3 text-[12px] leading-relaxed text-navy-700">
        <strong>All information below was reported by the patient</strong> using a self-tracking app. It contains no professional medical findings, diagnoses or test results. Intensity is self-rated from 0 to 10.
        {state.isDemo && <> <strong>Fictional demo data.</strong></>}
      </div>

      {regions.length === 0 && <p className="mt-6 text-[14px] text-navy-500">Select at least one body region to include.</p>}

      {report.regions.length > 0 && report.timeline.length === 0 && <p className="mt-6 text-[14px] text-navy-500">No recorded observations in the selected regions and period.</p>}
      {report.regions.map(({ bodyRegion: rid, observations, patterns }) => {
        if (!observations.length) return null
        const ids = new Set(observations.map((row) => row.observationId))
        const entries = report.timeline.filter((row) => row.bodyRegion === rid).map((row) => {
          const observation = byId.get(row.observationId)!
          const response = row.source === 'check-in' ? byFollowUp.get(row.id) : undefined
          const impact = response ? response.functionalImpact : observation.functionalImpact
          return {
            key: `${row.source}:${row.id}`, date: row.recordedAt,
            type: response?.progression ? `Follow-up: ${PROGRESSION_LABEL[response.progression].toLowerCase()}` : row.source === 'check-in' ? 'Follow-up' : 'Observation',
            side: sideLabel(observation.side), intensity: row.discomfort, impact: impact ? IMPACT_LABEL[impact] : '',
            note: response ? row.note : [row.symptom, row.note].filter(Boolean).join(' — '),
          }
        })
        const consults = state.consultations.filter((row) => inRange(row.date) && row.observationIds.some((id) => ids.has(id)))
        const notes = observations.flatMap((row) => byId.get(row.observationId)?.notes ?? [])
          .filter((row) => inRange(row.createdAt)).sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
        return (
          <section key={rid} className="mt-7">
            <h3 className="text-[16px] font-semibold">{regionById(rid).name}</h3>
            <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[13px] sm:grid-cols-4">
              <Kv k="First recorded in period" v={formatDate(entries[0].date)} />
              <Kv k="Observations" v={String(observations.length)} />
              <Kv k="Follow-ups completed" v={String(entries.length - observations.length)} />
              <Kv k="Reported unresolved" v={String(observations.filter((row) => row.status === 'unresolved').length)} />
            </dl>
            <ul className="mt-3 space-y-1 text-[13px] text-navy-700">
              {patterns.map((row) => <li key={row.symptom}>{row.symptom} · {row.observationCount} recorded · {discomfortText(row.discomfort)}</li>)}
              {observations.map((row) => row.reportedFrequency && <li key={row.observationId}>{formatDate(row.history[0].recordedAt)} · Reported frequency: {row.reportedFrequency === 'constant' ? 'constant' : 'comes and goes'}</li>)}
            </ul>
            <div className="overflow-x-auto print:overflow-visible">
            <table className="mt-3 w-full border-collapse text-left text-[12px]">
              <thead>
                <tr className="border-b border-line text-navy-500">
                  <th className="py-1.5 pr-2 font-medium">Date</th>
                  <th className="py-1.5 pr-2 font-medium">Entry</th>
                  <th className="py-1.5 pr-2 font-medium">Intensity</th>
                  <th className="py-1.5 pr-2 font-medium">Daily impact</th>
                  <th className="py-1.5 font-medium">Patient's words</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.key} className="border-b border-line/70 align-top">
                    <td className="whitespace-nowrap py-1.5 pr-2 tabular-nums">{formatDate(e.date)}</td>
                    <td className="py-1.5 pr-2">
                      {e.type}
                      {e.side ? ` (${e.side.toLowerCase()})` : ''}
                    </td>
                    <td className="py-1.5 pr-2 tabular-nums">{e.intensity ?? '—'}</td>
                    <td className="py-1.5 pr-2">{e.impact || '—'}</td>
                    <td className="py-1.5 text-navy-700">{e.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
            {consults.length > 0 && (
              <p className="mt-2 text-[12px] text-navy-700">
                <span className="font-medium">Previous consultations (as recorded by patient):</span> {consults.map((c) => `${formatDate(c.date)}, ${c.professional}${c.notes ? ` — ${c.notes}` : ''}`).join('; ')}
              </p>
            )}
            {notes.length > 0 && (
              <p className="mt-1 text-[12px] text-navy-700">
                <span className="font-medium">Patient notes:</span> {notes.map((n) => n.text).join(' · ')}
              </p>
            )}
          </section>
        )
      })}

      {(['mobility', 'sleepQuality', 'energy', 'dailyFunctioning'] as const).some((key) => functioning[key].populatedPeriods > 0) && (
        <section className="mt-7 break-inside-avoid">
          <h3 className="text-[16px] font-semibold">Everyday functioning</h3>
          <dl className="mt-2 grid grid-cols-2 gap-3 text-[13px]">
            {([
              ['mobility', 'Mobility'], ['sleepQuality', 'Sleep quality'], ['energy', 'Energy'], ['dailyFunctioning', 'Everyday tasks'],
            ] as const).map(([key, label]) => {
              const { baseline, latest } = functioning[key]
              return <Kv key={key} k={label} v={baseline === null || latest === null
                ? 'Insufficient comparable ratings'
                : `${toCheckinScale(baseline).toFixed(1)}/5 → ${toCheckinScale(latest).toFixed(1)}/5`} />
            })}
          </dl>
        </section>
      )}

      {report.questionsForHealthcareProfessional.length > 0 && (
        <section className="mt-7 break-inside-avoid">
          <h3 className="text-[16px] font-semibold">Questions I'd like to discuss</h3>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-[13px]">
            {report.questionsForHealthcareProfessional.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        </section>
      )}

      <footer className="mt-8 border-t border-line pt-3 text-[11px] text-navy-400">
        Generated by SIGNAL, a hackathon prototype (Conditra Hacks). Not a medical device. Patient-reported information only.
      </footer>
    </article>
  )
}

function Kv({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-[11px] text-navy-500">{k}</dt>
      <dd className="font-medium">{v}</dd>
    </div>
  )
}
