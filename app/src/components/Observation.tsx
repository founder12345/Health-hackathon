import { CalendarPlus, CheckCircle2, ChevronRight, MessageSquarePlus, Stethoscope, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { formatDate, relativeDays } from '../lib/dates'
import { regionById, sideLabel } from '../lib/regions'
import { FOLLOWUP_CAVEAT } from '../lib/safety'
import { useStore } from '../lib/store'
import type { FollowUp, FunctionalImpact, HealthObservation, Progression } from '../lib/types'
import { TrendChart } from './TrendChart'
import { Button, Chip, cx, Field, inputCls, IntensityBadge, Modal, StatusPill } from './ui'

export const IMPACT_LABEL: Record<FunctionalImpact, string> = { none: 'No daily impact', mild: 'Mild daily impact', moderate: 'Moderate daily impact', severe: 'Severe daily impact' }
export const PROGRESSION_LABEL: Record<Progression, string> = { resolved: 'Resolved', improved: 'Improved', unchanged: 'Unchanged', worsened: 'Worsened' }

export function observationTitle(o: HealthObservation) {
  const r = regionById(o.regionId)
  const s = sideLabel(o.side)
  if (o.side === 'left' || o.side === 'right') return `${s} ${r.single ?? r.name.toLowerCase()}`
  return `${r.name}${o.side === 'both' ? ' (both sides)' : ''}`
}

export function ObservationRow({ o, onOpen }: { o: HealthObservation; onOpen: () => void }) {
  const { now, snapshot } = useStore()
  const comparison = snapshot.followUps.find((row) => row.observationId === o.id)?.discomfort
  const li = comparison?.latest ?? comparison?.baseline ?? null
  return (
    <button onClick={onOpen} className="group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-canvas">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[14px] font-medium text-navy-900 first-letter:uppercase">{observationTitle(o)}</span>
          <StatusPill status={o.status} />
        </div>
        <p className="mt-0.5 truncate text-[13px] text-navy-500">
          {o.sensation} · recorded {relativeDays(o.createdAt, now)}
          {o.description ? ` · ${o.description}` : ''}
        </p>
      </div>
      {li !== null && <IntensityBadge value={li} />}
      <ChevronRight size={16} className="text-navy-300 transition-transform group-hover:translate-x-0.5" />
    </button>
  )
}

export function ObservationDetail({ observation, onClose }: { observation: HealthObservation | null; onClose: () => void }) {
  const { state, dispatch, now, notify, snapshot, mappedObservations } = useStore()
  const [note, setNote] = useState('')
  const [showConsult, setShowConsult] = useState(false)
  const [respond, setRespond] = useState<FollowUp | null>(null)
  const o = observation ? mappedObservations.find((x) => x.id === observation.id) ?? null : null
  if (!o) return null
  const progression = snapshot.followUps.find((row) => row.observationId === o.id)!
  const validCheckIns = new Set(progression.history.filter((row) => row.source === 'check-in').map((row) => row.id))
  const pendingReminders = new Set([...snapshot.reminders.due, ...snapshot.reminders.upcoming].map((row) => row.id))
  const fus = state.followUps.filter((row) => row.observationId === o.id && (validCheckIns.has(row.id) || pendingReminders.has(row.id)))
    .sort((a, b) => Date.parse(a.completedAt ?? a.scheduledAt) - Date.parse(b.completedAt ?? b.scheduledAt))
  const pending = fus.find((row) => pendingReminders.has(row.id))
  const points = progression.history.map((row) => ({ date: row.recordedAt, value: row.discomfort }))
  const consults = state.consultations.filter((c) => c.observationIds.includes(o.id))

  return (
    <>
      <Modal open={!respond && !showConsult} onClose={onClose} title={observationTitle(o).replace(/^./, (c) => c.toUpperCase())} wide>
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill status={o.status} />
          <span className="text-[13px] text-navy-500">
            {o.onsetDate ? `Started ${formatDate(o.onsetDate)} · ` : ''}Recorded {relativeDays(o.createdAt, now)}
          </span>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <Fact k="Experience" v={o.sensation} />
          <Fact k="Pattern" v={o.frequency === 'constant' ? 'Constant' : 'Comes and goes'} />
          <Fact k="At first entry" v={IMPACT_LABEL[o.functionalImpact]} />
        </div>
        {o.description && <p className="mt-4 rounded-xl bg-canvas p-3.5 text-[14px] text-navy-700">“{o.description}”</p>}
        {o.routineChanges.length > 0 && <p className="mt-3 text-[13px] text-navy-500">Routine changes noted: {o.routineChanges.join(', ')}</p>}

        {points.length > 1 && (
          <div className="mt-6">
            <p className="mb-2 text-[13px] font-medium text-navy-700">Reported intensity over time</p>
            <TrendChart series={[{ label: 'Intensity', color: '#2f7f78', points }]} min={0} max={10} height={150} yTicks={[0, 5, 10]} ariaLabel="Reported intensity over time" />
          </div>
        )}

        <div className="mt-6">
          <p className="mb-2 text-[13px] font-medium text-navy-700">History</p>
          <ol className="relative space-y-3 border-l border-line pl-5">
            <TimelineItem date={o.createdAt} title={`Observation recorded · ${o.intensity}/10`} body={IMPACT_LABEL[o.functionalImpact]} />
            {fus.map((f) =>
              f.status === 'completed' ? (
                <TimelineItem key={f.id} date={f.completedAt!} title={`Follow-up · ${f.progression ? PROGRESSION_LABEL[f.progression] : 'Response recorded'}${f.intensity !== undefined ? ` · ${f.intensity}/10` : ''}`} body={f.notes} tone="teal" />
              ) : f.status === 'scheduled' ? (
                <TimelineItem key={f.id} date={f.scheduledAt} title={new Date(f.scheduledAt) <= now ? 'Follow-up due' : 'Follow-up scheduled'} tone="amber" />
              ) : null,
            )}
            {consults.map((c) => (
              <TimelineItem key={c.id} date={c.date} title={`Consultation · ${c.professional}`} body={c.notes} tone="navy" />
            ))}
            {o.notes.map((n) => (
              <TimelineItem key={n.id} date={n.createdAt} title="Note" body={n.text} />
            ))}
          </ol>
        </div>

        <div className="mt-6 flex gap-2">
          <input className={inputCls} placeholder="Add a personal note…" value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && note.trim() && (dispatch({ type: 'ADD_NOTE', observationId: o.id, text: note.trim() }), setNote(''))} />
          <Button
            disabled={!note.trim()}
            onClick={() => {
              dispatch({ type: 'ADD_NOTE', observationId: o.id, text: note.trim() })
              setNote('')
            }}
          >
            <MessageSquarePlus size={16} /> Add
          </Button>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-4">
          {pending && new Date(pending.scheduledAt) <= now && (
            <Button variant="primary" onClick={() => setRespond(pending)}>
              Check in now
            </Button>
          )}
          {o.status !== 'resolved' && !pending && (
            <Button
              variant="soft"
              onClick={() => {
                dispatch({ type: 'SCHEDULE_FOLLOWUP', observationId: o.id, inDays: 3 })
                notify('Follow-up scheduled', 'We will check in with you in 3 days.')
              }}
            >
              <CalendarPlus size={16} /> Follow up in 3 days
            </Button>
          )}
          <Button onClick={() => setShowConsult(true)}>
            <Stethoscope size={16} /> Record consultation
          </Button>
          {o.status !== 'resolved' ? (
            <Button
              onClick={() => {
                dispatch({ type: 'UPDATE_OBSERVATION', id: o.id, patch: { status: 'resolved' } })
                notify('Marked as resolved')
              }}
            >
              <CheckCircle2 size={16} /> Mark resolved
            </Button>
          ) : (
            <Button onClick={() => dispatch({ type: 'UPDATE_OBSERVATION', id: o.id, patch: { status: 'active' } })}>Reopen</Button>
          )}
          <Button
            variant="ghost"
            className="ml-auto text-alert-600"
            onClick={() => {
              if (confirm('Delete this observation and its follow-ups? This cannot be undone.')) {
                dispatch({ type: 'DELETE_OBSERVATION', id: o.id })
                onClose()
              }
            }}
          >
            <Trash2 size={16} /> Delete
          </Button>
        </div>
      </Modal>
      <FollowUpResponse followUp={respond} onClose={() => setRespond(null)} />
      <ConsultationForm open={showConsult} observation={o} onClose={() => setShowConsult(false)} />
    </>
  )
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-xl border border-line px-3.5 py-2.5">
      <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-navy-400">{k}</p>
      <p className="mt-0.5 text-[14px] text-navy-900">{v}</p>
    </div>
  )
}

export function TimelineItem({ date, title, body, tone = 'sage' }: { date: string; title: string; body?: string; tone?: 'sage' | 'teal' | 'amber' | 'navy' }) {
  const dot = { sage: 'bg-sage-400', teal: 'bg-teal-500', amber: 'bg-amber-500', navy: 'bg-navy-700' }[tone]
  return (
    <li className="relative">
      <span className={cx('absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-surface', dot)} />
      <p className="text-[12px] text-navy-400">{formatDate(date)}</p>
      <p className="text-[14px] font-medium text-navy-900">{title}</p>
      {body && <p className="text-[13px] text-navy-500">{body}</p>}
    </li>
  )
}

export function FollowUpResponse({ followUp, onClose }: { followUp: FollowUp | null; onClose: () => void }) {
  const { state, dispatch, now, notify, snapshot } = useStore()
  const o = followUp ? state.observations.find((x) => x.id === followUp.observationId) : undefined
  const [progression, setProgression] = useState<Progression | ''>('')
  const [intensity, setIntensity] = useState<number | null>(null)
  const [impact, setImpact] = useState<FunctionalImpact | ''>('')
  const [notes, setNotes] = useState('')
  const [next, setNext] = useState(0)
  if (!followUp || !o) return null
  const previous = snapshot.followUps.find((row) => row.observationId === o.id)?.discomfort
  const current = intensity ?? previous?.latest ?? previous?.baseline ?? 5
  const reset = () => {
    setProgression('')
    setIntensity(null)
    setImpact('')
    setNotes('')
    setNext(0)
  }
  const submit = () => {
    dispatch({
      type: 'COMPLETE_FOLLOWUP',
      id: followUp.id,
      progression: progression as Progression,
      intensity: progression === 'resolved' ? undefined : intensity ?? undefined,
      functionalImpact: progression === 'resolved' ? undefined : impact || undefined,
      notes: notes.trim() || undefined,
      nextInDays: progression === 'resolved' ? null : next || null,
    })
    notify('Follow-up recorded', 'Added to this observation’s history.')
    reset()
    onClose()
  }
  return (
    <Modal open onClose={() => (reset(), onClose())} title="Follow-up check-in">
      <p className="text-[15px] text-navy-900">
        You recorded <span className="font-medium">{observationTitle(o).toLowerCase()}</span> discomfort {relativeDays(o.createdAt, now)}. How are you feeling today?
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {(['resolved', 'improved', 'unchanged', 'worsened'] as Progression[]).map((p) => (
          <Chip key={p} selected={progression === p} onClick={() => setProgression(p)} className="!rounded-xl py-2.5">
            {PROGRESSION_LABEL[p]}
          </Chip>
        ))}
      </div>
      {progression && progression !== 'resolved' && (
        <div className="animate-fade-up mt-5 space-y-5">
          <Field label="Current intensity" hint={intensity === null ? 'Optional · adjust to record a rating' : `${current}/10`}>
            <input type="range" min={0} max={10} value={current} onChange={(e) => setIntensity(Number(e.target.value))} className="w-full" aria-label="Current intensity" />
          </Field>
          <div>
            <p className="mb-2 text-[13px] font-medium text-navy-700">Effect on everyday activities</p>
            <div className="flex flex-wrap gap-2">
              {(['none', 'mild', 'moderate', 'severe'] as FunctionalImpact[]).map((i) => (
                <Chip key={i} selected={impact === i} onClick={() => setImpact(i)}>
                  {i[0].toUpperCase() + i.slice(1)}
                </Chip>
              ))}
            </div>
          </div>
          <Field label="Anything that changed?" hint="optional">
            <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Better after a walk" />
          </Field>
          <div>
            <p className="mb-2 text-[13px] font-medium text-navy-700">Next check-in</p>
            <div className="flex flex-wrap gap-2">
              {[1, 3, 7, 0].map((d) => (
                <Chip key={d} selected={next === d} onClick={() => setNext(d)}>
                  {d === 0 ? 'None' : d === 1 ? 'Tomorrow' : `In ${d} days`}
                </Chip>
              ))}
            </div>
          </div>
          {progression === 'worsened' && (
            <p className="rounded-xl bg-amber-100 p-3 text-[13px] text-navy-900 ring-1 ring-amber-200">
              Since it's getting worse, consider contacting a doctor or pharmacist rather than waiting for the next reminder.
            </p>
          )}
          <p className="text-[12px] text-navy-400">{FOLLOWUP_CAVEAT}</p>
        </div>
      )}
      <div className="mt-6 flex justify-between border-t border-line pt-4">
        <Button
          variant="ghost"
          onClick={() => {
            dispatch({ type: 'SKIP_FOLLOWUP', id: followUp.id })
            reset()
            onClose()
          }}
        >
          Skip
        </Button>
        <Button variant="primary" disabled={!progression} onClick={submit}>
          Save check-in
        </Button>
      </div>
    </Modal>
  )
}

export function ConsultationForm({ open, observation, onClose }: { open: boolean; observation?: HealthObservation; onClose: () => void }) {
  const { state, dispatch, now, notify } = useStore()
  const [date, setDate] = useState(now.toISOString().slice(0, 10))
  const [professional, setProfessional] = useState('General practitioner')
  const [notes, setNotes] = useState('')
  const [ids, setIds] = useState<string[]>(observation ? [observation.id] : [])
  const open_ = state.observations.filter((o) => o.status !== 'resolved' || ids.includes(o.id))
  return (
    <Modal open={open} onClose={onClose} title="Record a consultation">
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date">
            <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Professional">
            <input className={inputCls} value={professional} onChange={(e) => setProfessional(e.target.value)} />
          </Field>
        </div>
        <div>
          <p className="mb-2 text-[13px] font-medium text-navy-700">Related observations</p>
          <div className="flex flex-wrap gap-2">
            {open_.map((o) => (
              <Chip key={o.id} selected={ids.includes(o.id)} onClick={() => setIds((x) => (x.includes(o.id) ? x.filter((y) => y !== o.id) : [...x, o.id]))}>
                <span className="first-letter:uppercase">{observationTitle(o)}</span>
              </Chip>
            ))}
          </div>
        </div>
        <Field label="What you'd like to remember" hint="your own words">
          <textarea className={cx(inputCls, 'min-h-[80px]')} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <p className="text-[12px] text-navy-400">Recorded by you. SIGNAL stores this as patient-reported information, not as a medical record.</p>
      </div>
      <div className="mt-6 flex justify-end gap-2 border-t border-line pt-4">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="primary"
          disabled={!professional.trim()}
          onClick={() => {
            dispatch({ type: 'ADD_CONSULTATION', consultation: { date, professional: professional.trim(), notes: notes.trim(), observationIds: ids } })
            notify('Consultation recorded')
            setNotes('')
            onClose()
          }}
        >
          Save
        </Button>
      </div>
    </Modal>
  )
}
