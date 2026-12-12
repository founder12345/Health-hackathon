import { Menu, Bell, CalendarClock, FileText, LayoutGrid, Settings as SettingsIcon, ShieldCheck, Clock, PersonStanding, FastForward, RotateCcw, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { formatWeekday, relativeDays } from '../lib/dates'
import { regionPhrase } from '../lib/regions'
import { SAFETY_LINE } from '../lib/safety'
import { useStore } from '../lib/store'
import { cx } from './ui'

export const NAV = [
  { to: '/', label: 'Overview', icon: LayoutGrid },
  { to: '/body', label: 'Body Map', icon: PersonStanding },
  { to: '/timeline', label: 'Health Timeline', icon: Clock },
  { to: '/follow-ups', label: 'Follow-Ups', icon: CalendarClock },
  { to: '/preventive', label: 'Preventive Care', icon: ShieldCheck },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
]

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <div className={cx('flex items-center gap-2.5', className)}>
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
        <rect width="28" height="28" rx="8" fill="#14213d" />
        <path d="M5 15h4l2.5-6 4 11 2.5-5H23" fill="none" stroke="#8fcbc3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={cx("text-[15px] font-semibold tracking-[0.14em] text-navy-900", compact && "max-[420px]:sr-only")}>SIGNAL</span>
    </div>
  )
}

export function useDueFollowUps() {
  const { state, snapshot } = useStore()
  const observations = new Map(state.observations.map((row) => [row.id, row]))
  const reminders = new Map(state.followUps.map((row) => [row.id, row]))
  return snapshot.reminders.due.map((row) => ({
    followUp: reminders.get(row.id)!, observation: observations.get(row.observationId)!,
  }))
}

function ClockControl() {
  const { state, dispatch, now, notify } = useStore()
  const advance = (days: number) => {
    dispatch({ type: 'ADVANCE_CLOCK', days })
    notify(`Simulated time: +${days} day${days > 1 ? 's' : ''}`, 'Follow-ups that fall due will appear in notifications.')
  }
  return (
    <div className="flex items-center gap-1 rounded-lg border border-line bg-surface p-1 text-[12px]">
      <span className="px-2 text-navy-500">
        <span className="hidden sm:inline">{formatWeekday(now)}</span>
        <span className="hidden min-[400px]:inline sm:hidden">{now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
        {state.clockOffsetDays > 0 && <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-600" aria-label={`Simulated time: plus ${state.clockOffsetDays} days`}><span className="hidden sm:inline">simulated </span>+{state.clockOffsetDays}d</span>}
      </span>
      <button onClick={() => advance(1)} className="flex items-center gap-1 rounded-md px-2 py-1 font-medium text-navy-700 hover:bg-navy-100" title="Simulate one day passing">
        <FastForward size={13} /> 1d
      </button>
      <button onClick={() => advance(3)} className="rounded-md px-2 py-1 font-medium text-navy-700 hover:bg-navy-100" title="Simulate three days passing">
        3d
      </button>
      {state.clockOffsetDays > 0 && (
        <button onClick={() => dispatch({ type: 'RESET_CLOCK' })} className="rounded-md p-1 text-navy-500 hover:bg-navy-100" title="Back to real date" aria-label="Reset simulated time">
          <RotateCcw size={13} />
        </button>
      )}
    </div>
  )
}

function Notifications() {
  const due = useDueFollowUps()
  const { now } = useStore()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-navy-700 hover:bg-canvas"
        aria-label={`Notifications${due.length ? `, ${due.length} follow-up${due.length > 1 ? 's' : ''} due` : ''}`}
      >
        <Bell size={16} />
        {due.length > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-semibold text-white">{due.length}</span>}
      </button>
      {open && (
        <div className="animate-fade-up absolute right-0 z-40 mt-2 w-80 rounded-xl border border-line bg-surface p-2 shadow-lift">
          <p className="px-2 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-navy-400">Simulated notifications</p>
          {due.length === 0 && <p className="px-2 py-4 text-[13px] text-navy-500">You're all caught up.</p>}
          {due.map(({ followUp, observation }) => (
            <button
              key={followUp.id}
              onClick={() => {
                setOpen(false)
                navigate(`/follow-ups?respond=${followUp.id}`)
              }}
              className="block w-full rounded-lg px-2 py-2.5 text-left hover:bg-canvas"
            >
              <p className="text-[13px] text-navy-900">
                You recorded {regionPhrase(observation.regionId)} discomfort {relativeDays(observation.createdAt, now)}. How are you feeling today?
              </p>
              <p className="mt-0.5 text-[12px] font-medium text-teal-600">Check in →</p>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function MobileMenu() {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative lg:hidden">
      <button onClick={() => setOpen((o) => !o)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-navy-700" aria-label="Open menu" aria-expanded={open}>
        <Menu size={16} />
      </button>
      {open && (
        <nav className="animate-fade-up absolute right-0 z-40 mt-2 w-56 rounded-xl border border-line bg-surface p-1.5 shadow-lift" aria-label="All sections">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)} className={({ isActive }) => cx('flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] font-medium', isActive ? 'bg-canvas text-navy-900' : 'text-navy-500')}>
              <Icon size={16} /> {label}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  )
}

function Toasts() {
  const { toasts, dismissToast } = useStore()
  return (
    <div className="no-print pointer-events-none fixed bottom-20 right-4 z-[60] flex w-80 flex-col gap-2 lg:bottom-6" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="animate-fade-up pointer-events-auto flex items-start gap-3 rounded-xl border border-line bg-navy-900 p-3.5 text-white shadow-lift">
          <div className="flex-1">
            <p className="text-[13px] font-medium">{t.title}</p>
            {t.body && <p className="mt-0.5 text-[12px] text-navy-300">{t.body}</p>}
          </div>
          <button onClick={() => dismissToast(t.id)} className="text-navy-300 hover:text-white" aria-label="Dismiss">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  const { state } = useStore()
  const due = useDueFollowUps()
  return (
    <div className="min-h-screen lg:pl-64">
      {/* Sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-canvas px-4 py-6 lg:flex">
        <Logo className="px-2" />
        <nav className="mt-8 flex flex-col gap-0.5" aria-label="Main">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cx(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] font-medium transition-colors',
                  isActive ? 'bg-surface text-navy-900 shadow-soft ring-1 ring-line' : 'text-navy-500 hover:bg-navy-100/60 hover:text-navy-900',
                )
              }
            >
              <Icon size={17} strokeWidth={1.8} />
              <span className="flex-1">{label}</span>
              {to === '/follow-ups' && due.length > 0 && <span className="rounded-full bg-amber-100 px-1.5 text-[11px] font-semibold text-amber-600">{due.length}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-3">
          {state.isDemo && (
            <div className="rounded-xl border border-amber-200 bg-amber-100/60 p-3 text-[12px] text-amber-600">
              <p className="font-semibold">Fictional demo data</p>
              <p className="mt-0.5 text-navy-700">Alex Morgan, 45, is a fictional office worker tracking mobility and independence.</p>
            </div>
          )}
          <p className="px-1 text-[11px] leading-relaxed text-navy-400">{SAFETY_LINE}</p>
        </div>
      </aside>

      {/* Top bar */}
      <div className="no-print sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-canvas/90 px-4 py-3 backdrop-blur sm:px-8">
        <Logo className="shrink-0 lg:hidden" compact />
        <div className="hidden lg:block" />
        <div className="flex items-center gap-2">
          <ClockControl />
          <Notifications />
          <MobileMenu />
        </div>
      </div>

      {state.isDemo && (
        <div className="no-print border-b border-amber-200 bg-amber-100/70 px-4 py-1.5 text-center text-[12px] text-amber-600 lg:hidden">
          Fictional demo data — no real health records
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-8 lg:pb-12 lg:pt-8">{children}</main>

      {/* Mobile nav */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Main">
        {NAV.filter((n) => ['/', '/body', '/timeline', '/follow-ups', '/reports'].includes(n.to)).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => cx('relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium', isActive ? 'text-navy-900' : 'text-navy-400')}
          >
            <Icon size={20} strokeWidth={1.8} />
            {label.replace('Health ', '')}
            {to === '/follow-ups' && due.length > 0 && <span className="absolute right-[28%] top-1.5 h-2 w-2 rounded-full bg-amber-500" />}
          </NavLink>
        ))}
      </nav>
      <Toasts />
    </div>
  )
}
