import { BellRing, CalendarClock, CheckCircle2, FastForward } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FollowUpResponse, ObservationDetail, observationTitle, PROGRESSION_LABEL } from '../components/Observation'
import { Button, Card, cx, Empty, IntensityBadge, PageHeader, SectionTitle } from '../components/ui'
import { formatDate, relativeDays } from '../lib/dates'
import { regionPhrase } from '../lib/regions'
import { FOLLOWUP_CAVEAT } from '../lib/safety'
import { useStore } from '../lib/store'
import type { FollowUp, HealthObservation } from '../lib/types'

export function FollowUps() {
  const { state, now, dispatch, notify } = useStore()
  const [params, setParams] = useSearchParams()
  const [respond, setRespond] = useState<FollowUp | null>(null)
  const [detail, setDetail] = useState<HealthObservation | null>(null)
  const obs = (id: string) => state.observations.find((o) => o.id === id)

  useEffect(() => {
    const id = params.get('respond')
    if (id) {
      const f = state.followUps.find((x) => x.id === id && x.status === 'scheduled')
      if (f) setRespond(f)
      setParams({}, { replace: true })
    }
  }, [params, setParams, state.followUps])

  const { due, upcoming, done } = useMemo(() => {
    const valid = state.followUps.filter((f) => obs(f.observationId))
    return {
      due: valid.filter((f) => f.status === 'scheduled' && new Date(f.scheduledAt) <= now).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt)),
      upcoming: valid.filter((f) => f.status === 'scheduled' && new Date(f.scheduledAt) > now).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt)),
      done: valid.filter((f) => f.status === 'completed').sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, now])

  const recurring = state.observations.filter((o) => o.status !== 'resolved' && state.followUps.filter((f) => f.observationId === o.id && f.status === 'completed' && (f.progression === 'unchanged' || f.progression === 'worsened')).length >= 2)

  return (
    <div>
      <PageHeader
        title="Follow-Ups"
        subtitle="Short check-ins that turn one-off entries into a continuous story."
        action={
          <Button
            onClick={() => {
              dispatch({ type: 'ADVANCE_CLOCK', days: 3 })
              notify('Simulated time: +3 days', 'Any follow-ups now due appear below and in notifications.')
            }}
          >
            <FastForward size={16} /> Simulate 3 days
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <Card className="p-5 sm:p-6">
            <SectionTitle title="Due now" subtitle={due.length ? `${due.length} waiting for you` : undefined} />
            <div className="mt-4 space-y-3">
              {due.length === 0 && <Empty icon={<CheckCircle2 size={28} strokeWidth={1.5} />} title="You're all caught up" body="Use “Simulate 3 days” to see how follow-ups arrive over time." />}
              {due.map((f) => {
                const o = obs(f.observationId)!
                return (
                  <div key={f.id} className="animate-fade-up flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-100/40 p-4 sm:flex-row sm:items-center">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-amber-600 ring-1 ring-amber-200">
                      <BellRing size={17} />
                    </span>
                    <div className="flex-1">
                      <p className="text-[14px] text-navy-900">
                        You recorded {regionPhrase(o.regionId)} discomfort {relativeDays(o.createdAt, now)}. How are you feeling today?
                      </p>
                      <p className="text-[12px] text-navy-500">Due {relativeDays(f.scheduledAt, now)}</p>
                    </div>
                    <Button variant="primary" onClick={() => setRespond(f)}>
                      Check in
                    </Button>
                  </div>
                )
              })}
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <SectionTitle title="Completed" subtitle="Each follow-up is part of its observation's history." />
            <ul className="-mx-3 mt-3">
              {done.slice(0, 12).map((f) => {
                const o = obs(f.observationId)!
                return (
                  <li key={f.id}>
                    <button onClick={() => setDetail(o)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-canvas">
                      <ProgressionDot p={f.progression!} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-medium first-letter:uppercase">
                          {observationTitle(o)} · {PROGRESSION_LABEL[f.progression!].toLowerCase()}
                        </p>
                        <p className="truncate text-[12px] text-navy-400">
                          {formatDate(f.completedAt!)}
                          {f.notes ? ` · ${f.notes}` : ''}
                        </p>
                      </div>
                      {f.intensity !== undefined && <IntensityBadge value={f.intensity} />}
                    </button>
                  </li>
                )
              })}
              {done.length === 0 && <p className="px-3 text-[13px] text-navy-500">No completed follow-ups yet.</p>}
            </ul>
          </Card>
        </div>

        <div className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          <Card className="p-5">
            <SectionTitle title="Upcoming" />
            <ul className="mt-3 space-y-3">
              {upcoming.map((f) => {
                const o = obs(f.observationId)!
                return (
                  <li key={f.id} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-700">
                      <CalendarClock size={14} />
                    </span>
                    <div>
                      <p className="text-[14px] font-medium first-letter:uppercase">{observationTitle(o)}</p>
                      <p className="text-[12px] text-navy-500">
                        {formatDate(f.scheduledAt)} · {relativeDays(f.scheduledAt, now)}
                      </p>
                    </div>
                  </li>
                )
              })}
              {upcoming.length === 0 && <p className="text-[13px] text-navy-500">Nothing scheduled.</p>}
            </ul>
          </Card>
          {recurring.length > 0 && (
            <Card className="p-5">
              <SectionTitle title="Still unresolved" />
              <p className="mt-2 text-[13px] leading-relaxed text-navy-700">
                {recurring.map((o) => observationTitle(o).toLowerCase()).join(', ')} {recurring.length === 1 ? 'has' : 'have'} been reported as unchanged or worse in several follow-ups. This may be worth discussing with a healthcare professional.
              </p>
            </Card>
          )}
          <p className="px-1 text-[12px] leading-relaxed text-navy-400">{FOLLOWUP_CAVEAT}</p>
        </div>
      </div>

      <FollowUpResponse followUp={respond} onClose={() => setRespond(null)} />
      <ObservationDetail observation={detail} onClose={() => setDetail(null)} />
    </div>
  )
}

function ProgressionDot({ p }: { p: string }) {
  const c = { resolved: 'bg-sage-400', improved: 'bg-teal-500', unchanged: 'bg-navy-300', worsened: 'bg-amber-500' }[p] ?? 'bg-navy-300'
  return <span className={cx('h-2.5 w-2.5 shrink-0 rounded-full', c)} />
}
