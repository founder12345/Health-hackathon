import { ArrowRight, CalendarClock, Plus, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BodyFigure, useRegionStatus } from '../components/BodyFigure'
import { FunctionalCheckinModal } from '../components/FunctionalCheckinModal'
import { FunctionalDashboard } from '../components/FunctionalDashboard'
import { useDueFollowUps } from '../components/Layout'
import { FollowUpResponse, ObservationDetail, ObservationRow } from '../components/Observation'
import { SummaryCard } from '../components/SummaryCard'
import { Button, Card, Empty, SectionTitle } from '../components/ui'
import { daysBetween, formatShort, relativeDays } from '../lib/dates'
import { regionPhrase } from '../lib/regions'
import { useStore } from '../lib/store'
import type { FollowUp, HealthObservation } from '../lib/types'
import { Legend } from './BodyMapPage'

export function Overview() {
  const { state, now, mappedObservations } = useStore()
  const navigate = useNavigate()
  const due = useDueFollowUps()
  const status = useRegionStatus(mappedObservations)
  const [checkin, setCheckin] = useState(false)
  const [respond, setRespond] = useState<FollowUp | null>(null)
  const [detail, setDetail] = useState<HealthObservation | null>(null)
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const open = mappedObservations.filter((o) => o.status !== 'resolved').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const upcoming = state.preventive
    .filter((p) => p.status === 'planned' && daysBetween(now, p.scheduledDate) >= 0)
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
    .slice(0, 3)

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[13px] text-navy-500">{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-[28px]">
            {greeting}
            {state.profile.displayName ? `, ${state.profile.displayName}` : ''}.
          </h1>
          <p className="mt-1 text-[14px] text-navy-500">Understand your body today. Protect your health tomorrow.</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setCheckin(true)}>Functional check-in</Button>
          <Button variant="primary" onClick={() => navigate('/body')}>
            <Plus size={16} /> New observation
          </Button>
        </div>
      </header>

      {due.length > 0 && (
        <div className="animate-fade-up rounded-2xl border border-amber-200 bg-amber-100/60 p-4 shadow-soft sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-amber-600 ring-1 ring-amber-200">
              <CalendarClock size={18} />
            </span>
            <div className="flex-1">
              <p className="text-[14px] font-medium text-navy-900">
                You recorded {regionPhrase(due[0].observation.regionId)} discomfort {relativeDays(due[0].observation.createdAt, now)}. How are you feeling today?
              </p>
              {due.length > 1 && <p className="text-[12px] text-navy-500">+{due.length - 1} more follow-up{due.length > 2 ? 's' : ''} due</p>}
            </div>
            <Button variant="primary" onClick={() => setRespond(due[0].followUp)}>
              Check in
            </Button>
          </div>
        </div>
      )}

      {state.observations.length === 0 && (
        <Card className="p-6">
          <Empty
            title="Your health memory starts here"
            body="Record your first observation from the body map, or load the fictional demo profile from Settings."
            action={
              <Button variant="primary" onClick={() => navigate('/body')}>
                Open body map
              </Button>
            }
          />
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <SummaryCard />
        <Card className="p-5">
          <SectionTitle
            title="Your body map"
            action={
              <Link to="/body" className="text-[13px] font-medium text-teal-600 hover:text-teal-700">
                Open →
              </Link>
            }
          />
          <Link to="/body" className="mt-2 flex justify-center gap-2" aria-label="Open body map">
            <BodyFigure view="front" status={status} compact className="h-56 w-28" />
            <BodyFigure view="back" status={status} compact className="h-56 w-28" />
          </Link>
          <div className="mt-2">
            <Legend />
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <FunctionalDashboard onCheckin={() => setCheckin(true)} />
        <div className="space-y-6">
          <Card className="p-5">
            <SectionTitle title="Open observations" subtitle={`${open.length} not yet resolved`} />
            <div className="-mx-3 mt-2">
              {open.slice(0, 4).map((o) => (
                <ObservationRow key={o.id} o={o} onOpen={() => setDetail(o)} />
              ))}
              {open.length === 0 && <p className="px-3 py-3 text-[13px] text-navy-500">Nothing open right now.</p>}
            </div>
          </Card>
          <Card className="p-5">
            <SectionTitle
              title="Preventive care"
              action={
                <Link to="/preventive" className="text-[13px] font-medium text-teal-600 hover:text-teal-700">
                  View →
                </Link>
              }
            />
            <ul className="mt-3 space-y-3">
              {upcoming.map((p) => (
                <li key={p.id} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sage-100 text-sage-600">
                    <ShieldCheck size={14} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium leading-snug">{p.title}</p>
                    <p className="text-[12px] text-navy-500">
                      {formatShort(p.scheduledDate)} · {relativeDays(p.scheduledDate, now)}
                    </p>
                  </div>
                </li>
              ))}
              {upcoming.length === 0 && <p className="text-[13px] text-navy-500">No upcoming actions.</p>}
            </ul>
            <Link to="/preventive" className="mt-4 flex items-center gap-1 text-[13px] font-medium text-navy-500 hover:text-navy-900">
              Manage schedule <ArrowRight size={13} />
            </Link>
          </Card>
        </div>
      </div>

      <FunctionalCheckinModal open={checkin} onClose={() => setCheckin(false)} />
      <FollowUpResponse followUp={respond} onClose={() => setRespond(null)} />
      <ObservationDetail observation={detail} onClose={() => setDetail(null)} />
    </div>
  )
}
