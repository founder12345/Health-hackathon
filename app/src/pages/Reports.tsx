import { Plus, Printer, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { IMPACT_LABEL, PROGRESSION_LABEL } from '../components/Observation'
import { SummaryCard } from '../components/SummaryCard'
import { Button, Card, Chip, cx, inputCls, PageHeader, SectionTitle } from '../components/ui'
import { daysBetween, formatDate } from '../lib/dates'
import { functionalTrend, generateSummary, latestIntensity } from '../lib/insights'
import { REGIONS, regionById, sideLabel } from '../lib/regions'
import { useStore } from '../lib/store'

const RANGES = [
  { days: 90, label: '3 months' },
  { days: 180, label: '6 months' },
  { days: 365, label: '12 months' },
  { days: 100000, label: 'All time' },
]

export function Reports() {
  const { state, now, dispatch } = useStore()
  const summary = useMemo(() => generateSummary(state, now), [state, now])
  const usedRegions = REGIONS.filter((r) => state.observations.some((o) => o.regionId === r.id))
  const [range, setRange] = useState(90)
  const [regions, setRegions] = useState<string[]>(() => {
    const flagged = summary.patterns.filter((p) => p.hasActive).map((p) => p.regionId)
    return flagged.length ? flagged : usedRegions.map((r) => r.id)
  })
  const [newQ, setNewQ] = useState('')

  const suggested = summary.questions.filter((q) => !state.reportQuestions.includes(q))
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
                <p className="mb-1.5 text-[12px] font-medium text-navy-500">Suggested from your history</p>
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
  const inRange = (d: string) => daysBetween(d, now) <= range
  const trends = functionalTrend(state).filter((t) => t.direction !== 'unknown')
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

      {regions.map((rid) => {
        const obs = state.observations.filter((o) => o.regionId === rid && inRange(o.createdAt)).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        if (!obs.length) return null
        const fus = state.followUps.filter((f) => obs.some((o) => o.id === f.observationId) && f.status === 'completed').sort((a, b) => (a.completedAt ?? '').localeCompare(b.completedAt ?? ''))
        const entries = [
          ...obs.map((o) => ({ date: o.createdAt, type: 'Observation', side: sideLabel(o.side), intensity: o.intensity, impact: IMPACT_LABEL[o.functionalImpact].replace(' daily impact', ''), note: [o.sensation, o.description].filter(Boolean).join(' — ') })),
          ...fus.map((f) => ({ date: f.completedAt!, type: `Follow-up: ${PROGRESSION_LABEL[f.progression!].toLowerCase()}`, side: '', intensity: f.intensity, impact: f.functionalImpact ? IMPACT_LABEL[f.functionalImpact].replace(' daily impact', '') : '', note: f.notes ?? '' })),
        ].sort((a, b) => a.date.localeCompare(b.date))
        const first = obs[0]
        const last = obs[obs.length - 1]
        const latest = latestIntensity(last, state.followUps)
        const consults = state.consultations.filter((c) => c.observationIds.some((id) => obs.some((o) => o.id === id)))
        const notes = obs.flatMap((o) => o.notes)
        const routine = [...new Set(obs.flatMap((o) => o.routineChanges))]
        return (
          <section key={rid} className="mt-7 break-inside-avoid">
            <h3 className="text-[16px] font-semibold">{regionById(rid).name}</h3>
            <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[13px] sm:grid-cols-4">
              <Kv k="First recorded" v={formatDate(first.createdAt)} />
              <Kv k="Observations" v={String(obs.length)} />
              <Kv k="Follow-ups completed" v={String(fus.length)} />
              <Kv k="Intensity first → latest" v={`${first.intensity} → ${latest}/10`} />
              <Kv k="Current status" v={last.status[0].toUpperCase() + last.status.slice(1)} />
              <Kv k="Pattern" v={last.frequency === 'constant' ? 'Constant' : 'Comes and goes'} />
              {routine.length > 0 && <Kv k="Routine changes noted" v={routine.join(', ')} wide />}
            </dl>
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
                {entries.map((e, i) => (
                  <tr key={i} className="border-b border-line/70 align-top">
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

      {trends.length > 0 && (
        <section className="mt-7 break-inside-avoid">
          <h3 className="text-[16px] font-semibold">Everyday functioning (self-rated, 1–5)</h3>
          <table className="mt-2 w-full text-left text-[12px]">
            <thead>
              <tr className="border-b border-line text-navy-500">
                <th className="py-1.5 font-medium">Dimension</th>
                <th className="py-1.5 font-medium">Previous 3 check-ins</th>
                <th className="py-1.5 font-medium">Last 3 check-ins</th>
              </tr>
            </thead>
            <tbody>
              {trends.map((t) => (
                <tr key={t.key} className="border-b border-line/70">
                  <td className="py-1.5 first-letter:uppercase">{t.label}</td>
                  <td className="py-1.5 tabular-nums">{t.prior.toFixed(1)}</td>
                  <td className={cx('py-1.5 tabular-nums', t.direction === 'down' && 'font-semibold')}>{t.recent.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {state.reportQuestions.length > 0 && (
        <section className="mt-7 break-inside-avoid">
          <h3 className="text-[16px] font-semibold">Questions I'd like to discuss</h3>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-[13px]">
            {state.reportQuestions.map((q, i) => (
              <li key={i}>{q}</li>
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

function Kv({ k, v, wide }: { k: string; v: string; wide?: boolean }) {
  return (
    <div className={cx(wide && 'col-span-2 sm:col-span-4')}>
      <dt className="text-[11px] text-navy-500">{k}</dt>
      <dd className="font-medium">{v}</dd>
    </div>
  )
}
