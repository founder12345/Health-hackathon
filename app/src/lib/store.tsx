// Local-first data store. For the hackathon, all records live in the browser
// (localStorage) and are synthetic. The action shapes map 1:1 to the Supabase
// tables so the persistence layer can be swapped without touching the UI.
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react'
import { addDays, DAY } from './dates'
import { demoBackendEnabled } from './demo-api'
import { useDemoStorage } from './demo-storage'
import { mapObservations, snapshotFor } from './longitudinal'
import { buildDemoState, buildEmptyState } from './seed'
import type {
  AppState,
  Consultation,
  FollowUp,
  FunctionalCheckin,
  FunctionalImpact,
  HealthObservation,
  PreventiveAction,
  Progression,
} from './types'

const STORAGE_KEY = 'signal.fictional.v1'
const LEGACY_STORAGE_KEY = 'signal.state.v1'

export const uid = (_prefix = 'id') => {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export const simulatedNow = (offsetDays: number) => new Date(Date.now() + offsetDays * DAY)

type Action =
  | { type: 'ADD_OBSERVATION'; observation: HealthObservation; followUpInDays?: number | null }
  | { type: 'UPDATE_OBSERVATION'; id: string; patch: Partial<HealthObservation> }
  | { type: 'DELETE_OBSERVATION'; id: string }
  | { type: 'ADD_NOTE'; observationId: string; text: string }
  | { type: 'SCHEDULE_FOLLOWUP'; observationId: string; inDays: number }
  | {
      type: 'COMPLETE_FOLLOWUP'
      id: string
      progression: Progression
      intensity?: number
      functionalImpact?: FunctionalImpact
      notes?: string
      nextInDays?: number | null
    }
  | { type: 'SKIP_FOLLOWUP'; id: string }
  | { type: 'ADD_CHECKIN'; checkin: Omit<FunctionalCheckin, 'id' | 'createdAt'> }
  | { type: 'ADD_PREVENTIVE'; action: Omit<PreventiveAction, 'id' | 'status'> }
  | { type: 'TOGGLE_PREVENTIVE'; id: string }
  | { type: 'DELETE_PREVENTIVE'; id: string }
  | { type: 'ADD_CONSULTATION'; consultation: Omit<Consultation, 'id'> }
  | { type: 'SET_QUESTIONS'; questions: string[] }
  | { type: 'SET_NAME'; name: string }
  | { type: 'ADVANCE_CLOCK'; days: number }
  | { type: 'RESET_CLOCK' }
  | { type: 'LOAD_DEMO' }
  | { type: 'CLEAR_ALL' }
  | { type: 'IMPORT'; state: AppState }

const statusFromProgression = (p: Progression): HealthObservation['status'] =>
  p === 'resolved' ? 'resolved' : p === 'improved' ? 'improving' : 'active'

const trendFromProgression = (p: Progression): HealthObservation['trend'] =>
  p === 'worsened' ? 'worsening' : p === 'improved' ? 'improving' : 'unchanged'

function reducer(state: AppState, action: Action): AppState {
  const now = simulatedNow(state.clockOffsetDays)
  const nowIso = now.toISOString()
  const scheduleAt = (days: number) => {
    const d = addDays(now, days)
    d.setHours(9, 0, 0, 0)
    return d.toISOString()
  }

  switch (action.type) {
    case 'ADD_OBSERVATION': {
      if (state.observations.some((row) => row.id === action.observation.id)) return state
      const followUps = [...state.followUps]
      if (action.followUpInDays) {
        followUps.push({ id: uid('fu'), observationId: action.observation.id, scheduledAt: scheduleAt(action.followUpInDays), status: 'scheduled' })
      }
      return { ...state, observations: [...state.observations, action.observation], followUps }
    }
    case 'UPDATE_OBSERVATION': {
      const observations = state.observations.map((o) => (o.id === action.id ? { ...o, ...action.patch, updatedAt: nowIso, statusRecordedAt: action.patch.status ? nowIso : o.statusRecordedAt } : o))
      // Resolving an observation cancels its pending follow-ups.
      const followUps =
        action.patch.status === 'resolved'
          ? state.followUps.map((f) => (f.observationId === action.id && f.status === 'scheduled' ? { ...f, status: 'skipped' as const, cancelledAt: nowIso } : f))
          : state.followUps
      return { ...state, observations, followUps }
    }
    case 'DELETE_OBSERVATION':
      return {
        ...state,
        observations: state.observations.filter((o) => o.id !== action.id),
        consultations: state.consultations.map((row) => ({ ...row, observationIds: row.observationIds.filter((id) => id !== action.id) })),
        followUps: state.followUps.filter((f) => f.observationId !== action.id),
      }
    case 'ADD_NOTE':
      return {
        ...state,
        observations: state.observations.map((o) =>
          o.id === action.observationId ? { ...o, updatedAt: nowIso, notes: [...o.notes, { id: uid('note'), createdAt: nowIso, text: action.text }] } : o,
        ),
      }
    case 'SCHEDULE_FOLLOWUP':
      if (!state.observations.some((row) => row.id === action.observationId) ||
          state.followUps.some((row) => row.observationId === action.observationId && row.status === 'scheduled')) return state
      return {
        ...state,
        followUps: [...state.followUps, { id: uid('fu'), observationId: action.observationId, scheduledAt: scheduleAt(action.inDays), status: 'scheduled' }],
      }
    case 'COMPLETE_FOLLOWUP': {
      const target = state.followUps.find((f) => f.id === action.id)
      if (!target || target.status !== 'scheduled' || !state.observations.some((row) => row.id === target.observationId)) return state
      const followUps: FollowUp[] = state.followUps.map((row) => {
        if (row.id === action.id) {
          return { ...row, status: 'completed', completedAt: nowIso, progression: action.progression,
            intensity: action.intensity, functionalImpact: action.functionalImpact, notes: action.notes }
        }
        if (action.progression === 'resolved' && row.observationId === target.observationId && row.status === 'scheduled') {
          return { ...row, status: 'skipped', cancelledAt: nowIso }
        }
        return row
      })
      if (action.nextInDays && action.progression !== 'resolved' &&
          !followUps.some((row) => row.observationId === target.observationId && row.status === 'scheduled')) {
        followUps.push({ id: uid('fu'), observationId: target.observationId, scheduledAt: scheduleAt(action.nextInDays), status: 'scheduled' })
      }
      const observations = state.observations.map((o) =>
        o.id === target.observationId
          ? { ...o, status: statusFromProgression(action.progression), statusRecordedAt: nowIso, initialTrend: o.initialTrend !== undefined ? o.initialTrend : null, trend: trendFromProgression(action.progression), updatedAt: nowIso }
          : o,
      )
      return { ...state, followUps, observations }
    }
    case 'SKIP_FOLLOWUP':
      return { ...state, followUps: state.followUps.map((f) => (f.id === action.id && f.status === 'scheduled' ? { ...f, status: 'skipped', cancelledAt: nowIso } : f)) }
    case 'ADD_CHECKIN':
      return { ...state, checkins: [...state.checkins, { ...action.checkin, id: uid('chk'), createdAt: nowIso }] }
    case 'ADD_PREVENTIVE':
      return { ...state, preventive: [...state.preventive, { ...action.action, id: uid('prev'), status: 'planned' }] }
    case 'TOGGLE_PREVENTIVE':
      return {
        ...state,
        preventive: state.preventive.map((p) =>
          p.id === action.id
            ? p.status === 'completed'
              ? { ...p, status: 'planned', completedAt: undefined }
              : { ...p, status: 'completed', completedAt: nowIso }
            : p,
        ),
      }
    case 'DELETE_PREVENTIVE':
      return { ...state, preventive: state.preventive.filter((p) => p.id !== action.id) }
    case 'ADD_CONSULTATION':
      return {
        ...state,
        consultations: [...state.consultations, { ...action.consultation, id: uid('con') }],
        observations: state.observations.map((o) =>
          action.consultation.observationIds.includes(o.id) ? { ...o, discussedWithProfessional: true, updatedAt: nowIso } : o,
        ),
      }
    case 'SET_QUESTIONS':
      return { ...state, reportQuestions: action.questions }
    case 'SET_NAME':
      return { ...state, profile: { ...state.profile, displayName: action.name } }
    case 'ADVANCE_CLOCK':
      return { ...state, clockOffsetDays: Math.min(3650, state.clockOffsetDays + action.days) }
    case 'RESET_CLOCK':
      return { ...state, clockOffsetDays: 0 }
    case 'LOAD_DEMO':
      return buildDemoState(new Date(), uid)
    case 'CLEAR_ALL':
      return { ...buildEmptyState(), isDemo: true }
    case 'IMPORT':
      return action.state
  }
}

export function isLocalDemo(value: unknown): value is AppState {
  const state = value as AppState | null
  return Boolean(state?.version === 1 && state.isDemo === true && typeof state.profile?.displayName === 'string' &&
    Number.isInteger(state.clockOffsetDays) && state.clockOffsetDays >= 0 && state.clockOffsetDays <= 3650 &&
    Array.isArray(state.observations) && state.observations.every((row) => row && typeof row.id === 'string' &&
      typeof row.regionId === 'string' && typeof row.sensation === 'string' && typeof row.description === 'string' &&
      Number.isFinite(Date.parse(row.createdAt)) && Number.isFinite(Date.parse(row.updatedAt)) &&
      typeof row.onsetDate === 'string' && Number.isInteger(row.intensity) && row.intensity >= 0 && row.intensity <= 10 &&
      ['active', 'improving', 'resolved'].includes(row.status) &&
      Array.isArray(row.notes) && row.notes.every((note) => note && typeof note.text === 'string' && Number.isFinite(Date.parse(note.createdAt))) &&
      Array.isArray(row.routineChanges) && row.routineChanges.every((entry) => typeof entry === 'string')) &&
    [state.followUps, state.checkins, state.preventive, state.consultations].every((rows) =>
      Array.isArray(rows) && rows.every((row) => row && typeof row.id === 'string')) &&
    state.followUps.every((row) => Number.isFinite(Date.parse(row.scheduledAt))) &&
    state.checkins.every((row) => Number.isFinite(Date.parse(row.createdAt))) &&
    state.consultations.every((row) => Array.isArray(row.observationIds) && Number.isFinite(Date.parse(row.date))) &&
    Array.isArray(state.reportQuestions) && state.reportQuestions.every((row) => typeof row === 'string'))
}

function loadInitial(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (parsed && parsed.version === 1 && parsed.isDemo === false && Array.isArray(parsed.observations) && parsed.observations.length === 0) {
        return { ...buildEmptyState(), isDemo: true }
      }
      if (isLocalDemo(parsed)) return parsed
    }
  } catch {
    /* storage unavailable — fall back to demo data in memory */
  }
  return buildDemoState()
}

interface Toast {
  id: string
  title: string
  body?: string
}

interface StoreValue {
  state: AppState
  dispatch: (a: Action) => void
  now: Date
  snapshot: ReturnType<typeof snapshotFor>
  storage: Pick<ReturnType<typeof useDemoStorage>, 'status' | 'revision' | 'dirty'>
  mappedObservations: HealthObservation[]
  toasts: Toast[]
  notify: (title: string, body?: string) => void
  dismissToast: (id: string) => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => demoBackendEnabled ? buildEmptyState() : loadInitial())
  const [toasts, setToasts] = useState<Toast[]>([])
  const restore = useCallback((next: AppState) => dispatch({ type: 'IMPORT', state: next }), [])
  const storage = useDemoStorage(state, restore, uid)
  const [localError, setLocalError] = useState(false)

  useEffect(() => {
    if (storage.status !== 'local') return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      setLocalError(false)
    } catch {
      setLocalError(true)
    }
  }, [state, storage.status])

  const dismissToast = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const notify = useCallback(
    (title: string, body?: string) => {
      const id = uid('toast')
      setToasts((t) => [...t.slice(-1), { id, title, body }])
      setTimeout(() => dismissToast(id), 3500)
    },
    [dismissToast],
  )

  const now = useMemo(() => simulatedNow(state.clockOffsetDays), [state])
  const snapshot = useMemo(() => snapshotFor(state, now), [state, now])
  const mappedObservations = useMemo(() => mapObservations(state, snapshot), [state, snapshot])
  const value = { state, dispatch, now, snapshot, mappedObservations, storage, toasts, notify, dismissToast }
  if (storage.status === 'loading' || storage.status === 'unavailable') {
    return (
      <main className="mx-auto mt-20 max-w-md rounded-2xl border border-line bg-surface p-6">
        <h1 className="text-xl font-semibold">SIGNAL demo</h1>
        {storage.status === 'loading' ? <p role="status" className="mt-3">Loading fictional demo records…</p> : (
          <>
            <p role="alert" className="mt-3">The demo database is unavailable.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button className="rounded-lg bg-navy-900 px-4 py-2 text-white" onClick={storage.retry}>Retry connection</button>
              <button className="rounded-lg border border-line px-4 py-2" onClick={() => storage.useLocal(loadInitial)}>Use browser demo</button>
            </div>
          </>
        )}
      </main>
    )
  }
  return (
    <StoreContext.Provider value={value}>
      {storage.status === 'failed' && <p role="alert" className="bg-amber-100 px-4 py-2 text-center">These changes have not reached Supabase. <button className="underline" onClick={storage.retry}>Retry save</button></p>}
      {storage.status === 'conflict' && <p role="alert" className="bg-amber-100 px-4 py-2 text-center">This demo was changed in another tab. <button className="underline" onClick={() => window.location.reload()}>Reload saved records</button></p>}
      {localError && <p role="alert" className="bg-amber-100 px-4 py-2 text-center">Browser storage is unavailable. Changes last for this session.</p>}
      {children}
    </StoreContext.Provider>
  )
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
