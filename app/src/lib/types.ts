// Core domain types for SIGNAL. These mirror the Supabase schema in
// supabase/migrations/0001_init.sql (snake_case there, camelCase here).

export type Side = 'left' | 'right' | 'both' | 'center'
export type BodyView = 'front' | 'back'

/** User-reported progression. Never a medical severity or risk level. */
export type ObservationStatus = 'active' | 'improving' | 'resolved'

export type Frequency = 'constant' | 'occasional'
export type FunctionalImpact = 'none' | 'mild' | 'moderate' | 'severe'
export type Trend = 'improving' | 'unchanged' | 'worsening'
export type YesNoUnsure = 'yes' | 'no' | 'unsure'
export type Progression = 'resolved' | 'improved' | 'unchanged' | 'worsened'

export interface ObservationNote {
  id: string
  createdAt: string
  text: string
}

export interface HealthObservation {
  id: string
  regionId: string
  side: Side
  sensation: string
  description: string
  onsetDate: string
  intensity: number // 0–10, self-reported
  frequency: Frequency
  previousEpisodes: YesNoUnsure
  routineChanges: string[]
  functionalImpact: FunctionalImpact
  trend: Trend
  discussedWithProfessional: boolean
  initialTrend?: Trend | null
  statusRecordedAt?: string
  status: ObservationStatus
  createdAt: string
  updatedAt: string
  notes: ObservationNote[]
}

export interface FollowUp {
  id: string
  observationId: string
  scheduledAt: string
  completedAt?: string
  cancelledAt?: string
  intensity?: number
  progression?: Progression
  functionalImpact?: FunctionalImpact
  notes?: string
  status: 'scheduled' | 'completed' | 'skipped'
}

export interface FunctionalCheckin {
  id: string
  createdAt: string
  mobility: number // 1–5
  energy: number
  sleepQuality: number
  dailyFunctioning: number
  activity: number
}

export interface PreventiveAction {
  id: string
  title: string
  description: string
  source: string
  scheduledDate: string
  status: 'planned' | 'completed'
  completedAt?: string
}

export interface Consultation {
  id: string
  date: string
  professional: string
  observationIds: string[]
  notes: string
}

export interface AppState {
  version: 1
  profile: { displayName: string }
  isDemo: boolean
  /** Simulated time progression, in days, for demos. */
  clockOffsetDays: number
  observations: HealthObservation[]
  followUps: FollowUp[]
  checkins: FunctionalCheckin[]
  preventive: PreventiveAction[]
  consultations: Consultation[]
  reportQuestions: string[]
}
