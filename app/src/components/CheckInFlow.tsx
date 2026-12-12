import { AlertTriangle, ArrowLeft, Check, Phone } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { daysBetween, isoDate, addDays, relativeDays } from '../lib/dates'
import { regionById, regionPhrase } from '../lib/regions'
import { EMERGENCY_NUMBERS, FOLLOWUP_CAVEAT, redFlagsFor } from '../lib/safety'
import { uid, useStore } from '../lib/store'
import type { Frequency, FunctionalImpact, HealthObservation, Side, Trend, YesNoUnsure } from '../lib/types'
import { Button, Chip, cx, inputCls } from './ui'

const SENSATIONS = ['Ache', 'Sharp pain', 'Stiffness', 'Tingling or numbness', 'Swelling', 'Weakness', 'Skin change', 'Other']
const ONSET = [
  { id: 'today', label: 'Today', days: 0 },
  { id: 'days', label: 'In the last few days', days: 3 },
  { id: 'weeks', label: '1–4 weeks ago', days: 14 },
  { id: 'month', label: 'Over a month ago', days: 45 },
]
const ROUTINE = ['New exercise', 'More desk time', 'Less exercise', 'Less sleep', 'More stress', 'Travel', 'Minor knock or strain', 'Nothing I can think of']
const IMPACT: Array<{ id: FunctionalImpact; label: string; hint: string }> = [
  { id: 'none', label: 'Not at all', hint: 'I can do everything as usual' },
  { id: 'mild', label: 'A little', hint: 'Noticeable, but I manage' },
  { id: 'moderate', label: 'Quite a bit', hint: 'Some tasks are harder or avoided' },
  { id: 'severe', label: 'A lot', hint: 'It stops me doing everyday things' },
]
const FOLLOW = [
  { days: 1, label: 'Tomorrow' },
  { days: 3, label: 'In 3 days' },
  { days: 7, label: 'In a week' },
  { days: 0, label: 'No reminder' },
]

type Step = 'safety' | 'what' | 'when' | 'intensity' | 'impact' | 'context' | 'review'

interface Props {
  regionId: string
  initialSide: Side
  onDone: (observation?: HealthObservation) => void
  onCancel: () => void
}

export function CheckInFlow({ regionId, initialSide, onDone, onCancel }: Props) {
  const { state, dispatch, now, notify } = useStore()
  const region = regionById(regionId)
  const prior = useMemo(() => state.observations.filter((o) => o.regionId === regionId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [state.observations, regionId])

  const [flags, setFlags] = useState<string[]>([])
  const [emergency, setEmergency] = useState(false)
  const [side, setSide] = useState<Side>(region.bilateral ? (initialSide === 'center' ? 'right' : initialSide) : 'center')
  const [sensation, setSensation] = useState('')
  const [description, setDescription] = useState('')
  const [onset, setOnset] = useState<string>('')
  const [customDate, setCustomDate] = useState('')
  const [previous, setPrevious] = useState<YesNoUnsure | ''>(prior.length ? 'yes' : '')
  const [intensity, setIntensity] = useState(4)
  const [frequency, setFrequency] = useState<Frequency | ''>('')
  const [impact, setImpact] = useState<FunctionalImpact | ''>('')
  const [trend, setTrend] = useState<Trend | ''>('')
  const [routine, setRoutine] = useState<string[]>([])
  const [discussed, setDiscussed] = useState<boolean | null>(null)
  const [followIn, setFollowIn] = useState(0)
  const submitted = useRef(false)

  // Adaptive path: skip questions whose answers we already know.
  const startedToday = onset === 'today' || (onset === 'custom' && customDate === isoDate(now))
  const steps: Step[] = ['safety', 'what', 'when', 'intensity', 'impact', 'context', 'review']
  const [step, setStep] = useState<Step>('safety')
  const idx = steps.indexOf(step)
  const go = (dir: 1 | -1) => setStep(steps[Math.min(steps.length - 1, Math.max(0, idx + dir))])

  const onsetDate = onset === 'custom' ? customDate : isoDate(addDays(now, -(ONSET.find((o) => o.id === onset)?.days ?? 0)))
  const highIntensityHint = intensity >= 8 && (frequency === 'constant' || trend === 'worsening' || impact === 'severe')

  const canNext: Record<Step, boolean> = {
    safety: true,
    what: !!sensation,
    when: !!onset && (onset !== 'custom' || !!customDate) && (prior.length > 0 || !!previous),
    intensity: !!frequency,
    impact: !!impact && (startedToday || !!trend),
    context: discussed !== null,
    review: true,
  }

  const save = () => {
    if (submitted.current) return
    submitted.current = true
    const nowIso = now.toISOString()
    const observation: HealthObservation = {
      id: uid('obs'),
      regionId,
      side,
      sensation,
      description: description.trim(),
      onsetDate,
      intensity,
      frequency: frequency as Frequency,
      previousEpisodes: (previous || 'unsure') as YesNoUnsure,
      routineChanges: routine.filter((r) => r !== 'Nothing I can think of'),
      functionalImpact: impact as FunctionalImpact,
      trend: (trend || 'unchanged') as Trend,
      initialTrend: trend || null,
      discussedWithProfessional: !!discussed,
      status: trend === 'improving' ? 'improving' : 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
      notes: [],
    }
    dispatch({ type: 'ADD_OBSERVATION', observation, followUpInDays: followIn || null })
    notify('Observation recorded', followIn ? `We'll check in with you ${FOLLOW.find((f) => f.days === followIn)?.label.toLowerCase()}.` : 'Added to your health timeline.')
    onDone(observation)
  }

  if (emergency) return <EmergencyPanel onBack={() => setEmergency(false)} onClose={onCancel} />

  const flagList = redFlagsFor(regionId)

  return (
    <div className="flex h-full flex-col">
      {/* progress */}
      <div className="mb-5 flex items-center gap-3">
        {idx > 0 ? (
          <button onClick={() => go(-1)} className="rounded-md p-1 text-navy-500 hover:bg-navy-100" aria-label="Previous question">
            <ArrowLeft size={18} />
          </button>
        ) : (
          <span className="w-[26px]" />
        )}
        <div className="flex flex-1 gap-1" aria-hidden>
          {steps.map((s, i) => (
            <span key={s} className={cx('h-1 flex-1 rounded-full transition-colors', i <= idx ? 'bg-teal-500' : 'bg-navy-100')} />
          ))}
        </div>
        <span className="text-[12px] tabular-nums text-navy-400">
          {idx + 1}/{steps.length}
        </span>
      </div>

      <div key={step} className="animate-fade-up flex-1">
        {step === 'safety' && (
          <Q title="First, a quick safety check" sub="Are you experiencing any of these right now?">
            <div className="space-y-2">
              {flagList.map((f) => (
                <label key={f.id} className={cx('flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-[14px] transition-colors', flags.includes(f.id) ? 'border-alert-600 bg-alert-100' : 'border-line hover:border-line-strong')}>
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 accent-[#b4473a]"
                    checked={flags.includes(f.id)}
                    onChange={(e) => setFlags((x) => (e.target.checked ? [...x, f.id] : x.filter((y) => y !== f.id)))}
                  />
                  <span className="text-navy-900">{f.label}</span>
                </label>
              ))}
            </div>
            <p className="mt-3 text-[12px] text-navy-400">Prototype screening list. Not yet reviewed by a clinician.</p>
          </Q>
        )}

        {step === 'what' && (
          <Q title="What are you experiencing?" sub={`${region.name}${region.bilateral ? '' : ''}`}>
            {region.bilateral && (
              <div className="mb-5">
                <p className="mb-2 text-[13px] font-medium text-navy-700">Which side?</p>
                <div className="flex flex-wrap gap-2">
                  {(['left', 'right', 'both'] as Side[]).map((s) => (
                    <Chip key={s} selected={side === s} onClick={() => setSide(s)}>
                      {s === 'both' ? 'Both' : s[0].toUpperCase() + s.slice(1)}
                    </Chip>
                  ))}
                </div>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {SENSATIONS.map((s) => (
                <Chip key={s} selected={sensation === s} onClick={() => setSensation(s)}>
                  {s}
                </Chip>
              ))}
            </div>
            <textarea
              className={cx(inputCls, 'mt-4 min-h-[84px] resize-none')}
              placeholder="In your own words (optional) — e.g. 'Dull ache after sitting for long periods'"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={400}
            />
          </Q>
        )}

        {step === 'when' && (
          <Q title="When did it begin?">
            <div className="grid gap-2 sm:grid-cols-2">
              {ONSET.map((o) => (
                <Chip key={o.id} selected={onset === o.id} onClick={() => setOnset(o.id)} className="!rounded-xl py-2.5 text-left">
                  {o.label}
                </Chip>
              ))}
              <Chip selected={onset === 'custom'} onClick={() => setOnset('custom')} className="!rounded-xl py-2.5 text-left">
                Pick a date
              </Chip>
            </div>
            {onset === 'custom' && (
              <input type="date" className={cx(inputCls, 'mt-3 max-w-xs')} max={isoDate(now)} value={customDate} onChange={(e) => setCustomDate(e.target.value)} aria-label="Start date" />
            )}
            {prior.length > 0 ? (
              <div className="mt-6 rounded-xl bg-teal-50 p-3.5 text-[13px] text-teal-700 ring-1 ring-teal-100">
                You've recorded {regionPhrase(regionId)} discomfort {prior.length === 1 ? 'once' : `${prior.length} times`} before, most recently {relativeDays(prior[0].createdAt, now)}. This entry will be linked to that history.
              </div>
            ) : (
              <div className="mt-6">
                <p className="mb-2 text-[13px] font-medium text-navy-700">Has this happened before?</p>
                <div className="flex flex-wrap gap-2">
                  {(['yes', 'no', 'unsure'] as YesNoUnsure[]).map((v) => (
                    <Chip key={v} selected={previous === v} onClick={() => setPrevious(v)}>
                      {v === 'unsure' ? 'Not sure' : v[0].toUpperCase() + v.slice(1)}
                    </Chip>
                  ))}
                </div>
              </div>
            )}
          </Q>
        )}

        {step === 'intensity' && (
          <Q title="How intense is it right now?" sub="0 is no discomfort, 10 is the worst you can imagine.">
            <div className="rounded-2xl border border-line p-5">
              <div className="flex items-baseline justify-center gap-1">
                <span className="text-5xl font-semibold tabular-nums tracking-tight">{intensity}</span>
                <span className="text-lg text-navy-400">/10</span>
              </div>
              <input type="range" min={0} max={10} step={1} value={intensity} onChange={(e) => setIntensity(Number(e.target.value))} className="mt-4 w-full" aria-label="Intensity from 0 to 10" />
              <div className="mt-1 flex justify-between text-[11px] text-navy-400">
                <span>None</span>
                <span>Moderate</span>
                <span>Worst imaginable</span>
              </div>
            </div>
            <p className="mb-2 mt-6 text-[13px] font-medium text-navy-700">Is it constant or does it come and go?</p>
            <div className="flex flex-wrap gap-2">
              <Chip selected={frequency === 'constant'} onClick={() => setFrequency('constant')}>
                Constant
              </Chip>
              <Chip selected={frequency === 'occasional'} onClick={() => setFrequency('occasional')}>
                Comes and goes
              </Chip>
            </div>
          </Q>
        )}

        {step === 'impact' && (
          <Q title="Does it interfere with your daily activities?">
            <div className="space-y-2">
              {IMPACT.map((i) => (
                <button
                  key={i.id}
                  onClick={() => setImpact(i.id)}
                  aria-pressed={impact === i.id}
                  className={cx('flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition-colors', impact === i.id ? 'border-navy-900 ring-1 ring-navy-900' : 'border-line hover:border-line-strong')}
                >
                  <span>
                    <span className="block text-[14px] font-medium">{i.label}</span>
                    <span className="block text-[12px] text-navy-500">{i.hint}</span>
                  </span>
                  {impact === i.id && <Check size={16} className="text-navy-900" />}
                </button>
              ))}
            </div>
            {!startedToday && (
              <>
                <p className="mb-2 mt-6 text-[13px] font-medium text-navy-700">Since it started, is it…</p>
                <div className="flex flex-wrap gap-2">
                  {(['improving', 'unchanged', 'worsening'] as Trend[]).map((t) => (
                    <Chip key={t} selected={trend === t} onClick={() => setTrend(t)}>
                      {t[0].toUpperCase() + t.slice(1)}
                    </Chip>
                  ))}
                </div>
              </>
            )}
          </Q>
        )}

        {step === 'context' && (
          <Q title="Has anything changed in your routine recently?" sub="Optional. Pick any that apply.">
            <div className="flex flex-wrap gap-2">
              {ROUTINE.map((r) => (
                <Chip
                  key={r}
                  selected={routine.includes(r)}
                  onClick={() =>
                    setRoutine((x) => (r === 'Nothing I can think of' ? ['Nothing I can think of'] : x.includes(r) ? x.filter((y) => y !== r) : [...x.filter((y) => y !== 'Nothing I can think of'), r]))
                  }
                >
                  {r}
                </Chip>
              ))}
            </div>
            <p className="mb-2 mt-6 text-[13px] font-medium text-navy-700">Have you already discussed it with a healthcare professional?</p>
            <div className="flex gap-2">
              <Chip selected={discussed === true} onClick={() => setDiscussed(true)}>
                Yes
              </Chip>
              <Chip selected={discussed === false} onClick={() => setDiscussed(false)}>
                Not yet
              </Chip>
            </div>
          </Q>
        )}

        {step === 'review' && (
          <Q title="Review and save">
            <dl className="divide-y divide-line rounded-xl border border-line text-[14px]">
              <Row k="Region" v={`${region.name}${side !== 'center' ? ` · ${side === 'both' ? 'both sides' : side}` : ''}`} />
              <Row k="Experience" v={sensation + (description ? ` — “${description}”` : '')} />
              <Row k="Started" v={onsetDate ? `${relativeDays(onsetDate, now)}` : '—'} />
              <Row k="Intensity" v={`${intensity}/10 · ${frequency === 'constant' ? 'constant' : 'comes and goes'}`} />
              <Row k="Daily impact" v={IMPACT.find((i) => i.id === impact)?.label ?? '—'} />
              {!startedToday && <Row k="Trend" v={trend || '—'} />}
              {routine.length > 0 && <Row k="Routine changes" v={routine.join(', ')} />}
            </dl>

            {highIntensityHint && (
              <div className="mt-4 flex gap-3 rounded-xl bg-amber-100 p-3.5 text-[13px] text-navy-900 ring-1 ring-amber-200">
                <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600" />
                <p>You've described strong discomfort that's affecting you. Consider contacting a doctor or pharmacist today rather than waiting for a reminder.</p>
              </div>
            )}

            <p className="mb-2 mt-6 text-[13px] font-medium text-navy-700">Check in with me again</p>
            <div className="flex flex-wrap gap-2">
              {FOLLOW.map((f) => (
                <Chip key={f.days} selected={followIn === f.days} onClick={() => setFollowIn(f.days)}>
                  {f.label}
                </Chip>
              ))}
            </div>
            <p className="mt-3 text-[12px] leading-relaxed text-navy-400">{FOLLOWUP_CAVEAT}</p>
          </Q>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        {step === 'safety' ? (
          flags.length > 0 ? (
            <Button variant="danger" onClick={() => setEmergency(true)}>
              Get urgent guidance
            </Button>
          ) : (
            <Button variant="primary" onClick={() => go(1)}>
              None of these — continue
            </Button>
          )
        ) : step === 'review' ? (
          <Button variant="primary" onClick={save}>
            <Check size={16} /> Save observation
          </Button>
        ) : (
          <Button variant="primary" disabled={!canNext[step]} onClick={() => go(1)}>
            Continue
          </Button>
        )}
      </div>
    </div>
  )
}

function Q({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-[19px] font-semibold tracking-tight text-navy-900">{title}</h3>
      {sub && <p className="mt-1 text-[13px] text-navy-500">{sub}</p>}
      <div className="mt-5">{children}</div>
    </div>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex gap-4 px-4 py-2.5">
      <dt className="w-32 shrink-0 text-navy-500">{k}</dt>
      <dd className="text-navy-900 first-letter:uppercase">{v}</dd>
    </div>
  )
}

export function EmergencyPanel({ onBack, onClose }: { onBack?: () => void; onClose: () => void }) {
  return (
    <div className="animate-fade-up">
      <div className="rounded-2xl bg-alert-100 p-5 ring-1 ring-alert-600/30">
        <div className="flex items-center gap-2 text-alert-700">
          <AlertTriangle size={20} />
          <h3 className="text-[18px] font-semibold">This may need urgent attention</h3>
        </div>
        <p className="mt-2 text-[14px] text-navy-900">
          What you selected can be a sign of something that needs care now. Please don't wait for a follow-up reminder. Contact emergency services, or a doctor right away if you're unsure.
        </p>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {EMERGENCY_NUMBERS.map((n) => (
            <a key={n.number} href={`tel:${n.number}`} className="flex items-center gap-3 rounded-xl bg-surface p-3 ring-1 ring-alert-600/20 hover:ring-alert-600/50">
              <Phone size={18} className="text-alert-600" />
              <span>
                <span className="block text-[18px] font-semibold leading-none">{n.number}</span>
                <span className="mt-1 block text-[11px] text-navy-500">{n.label}</span>
              </span>
            </a>
          ))}
        </div>
      </div>
      <p className="mt-4 text-[12px] text-navy-400">
        SIGNAL doesn't record this as an ordinary observation or schedule a delayed follow-up. Prototype guidance: these escalation rules must be reviewed by clinicians before real-world use.
      </p>
      <div className="mt-6 flex justify-between border-t border-line pt-4">
        {onBack ? (
          <Button variant="ghost" onClick={onBack}>
            I selected this by mistake
          </Button>
        ) : (
          <span />
        )}
        <Button onClick={onClose}>Close</Button>
      </div>
    </div>
  )
}

export const daysSince = (iso: string, now: Date) => daysBetween(iso, now)
