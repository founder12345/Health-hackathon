import { isFictionalDemo } from './demo-validation.ts'
import type { AppState, FollowUp, HealthObservation } from './types.ts'

export function encodeDemo(state: AppState) {
  return {
    display_name: state.profile.displayName, clock_offset: state.clockOffsetDays, questions: state.reportQuestions,
    observations: state.observations.map((row) => ({
      id: row.id, body_region_id: row.regionId, side: row.side, sensation: row.sensation, description: row.description,
      onset_date: row.onsetDate || null, reported_intensity: row.intensity, frequency: row.frequency,
      previous_episodes: row.previousEpisodes, routine_changes: row.routineChanges, functional_impact: row.functionalImpact,
      trend: row.trend, initial_trend: row.initialTrend ?? null, status_recorded_at: row.statusRecordedAt ?? null,
      discussed_with_professional: row.discussedWithProfessional, status: row.status,
      created_at: row.createdAt, updated_at: row.updatedAt,
    })),
    notes: state.observations.flatMap((row) => row.notes.map((note) => ({
      id: note.id, observation_id: row.id, created_at: note.createdAt, text: note.text,
    }))),
    follow_ups: state.followUps.map((row) => ({
      id: row.id, observation_id: row.observationId, scheduled_at: row.scheduledAt,
      completed_at: row.completedAt ?? null, cancelled_at: row.cancelledAt ?? null,
      reported_intensity: row.intensity ?? null, progression: row.progression ?? null,
      functional_impact: row.functionalImpact ?? null, notes: row.notes ?? null, status: row.status,
    })),
    checkins: state.checkins.map((row) => ({
      id: row.id, created_at: row.createdAt, mobility_rating: row.mobility, energy_rating: row.energy,
      sleep_quality: row.sleepQuality, daily_functioning: row.dailyFunctioning, activity_rating: row.activity,
    })),
    preventive: state.preventive.map((row) => ({
      id: row.id, title: row.title, description: row.description, source: row.source,
      scheduled_date: row.scheduledDate || null, status: row.status, completed_at: row.completedAt ?? null,
    })),
    consultations: state.consultations.map((row) => ({
      id: row.id, date: row.date, professional: row.professional, observation_ids: row.observationIds, notes: row.notes,
    })),
  }
}

type DemoSnapshot = ReturnType<typeof encodeDemo> & { revision: number }

export function decodeDemo(value: unknown): { revision: number; state: AppState } {
  const data = value as DemoSnapshot | null
  if (!data || !Number.isInteger(data.revision) || data.revision < 1 ||
      !Number.isInteger(data.clock_offset) || !Array.isArray(data.questions) ||
      ![data.observations, data.notes, data.follow_ups, data.checkins, data.preventive, data.consultations].every(Array.isArray)) {
    throw new Error('Invalid demo snapshot')
  }
  const notesByObservation = new Map<string, HealthObservation['notes']>()
  const observationIds = new Set(data.observations.map((row) => row?.id))
  const noteIds = new Set<string>()
  for (const row of data.notes) {
    if (!row || !observationIds.has(row.observation_id) || noteIds.has(row.id)) {
      throw new Error('Invalid demo snapshot records')
    }
    noteIds.add(row.id)
    const notes = notesByObservation.get(row.observation_id) ?? []
    notes.push({ id: row.id, createdAt: row.created_at, text: row.text })
    notesByObservation.set(row.observation_id, notes)
  }
  const observations: HealthObservation[] = data.observations.map((row) => ({
    id: row.id, regionId: row.body_region_id, side: row.side, sensation: row.sensation, description: row.description,
    onsetDate: row.onset_date ?? '', intensity: row.reported_intensity, frequency: row.frequency,
    previousEpisodes: row.previous_episodes, routineChanges: row.routine_changes, functionalImpact: row.functional_impact,
    trend: row.trend, initialTrend: row.initial_trend, statusRecordedAt: row.status_recorded_at ?? undefined,
    discussedWithProfessional: row.discussed_with_professional, status: row.status,
    createdAt: row.created_at, updatedAt: row.updated_at, notes: notesByObservation.get(row.id) ?? [],
  }))
  const followUps: FollowUp[] = data.follow_ups.map((row) => ({
    id: row.id, observationId: row.observation_id, scheduledAt: row.scheduled_at,
    completedAt: row.completed_at ?? undefined, cancelledAt: row.cancelled_at ?? undefined,
    intensity: row.reported_intensity ?? undefined, progression: row.progression ?? undefined,
    functionalImpact: row.functional_impact ?? undefined, notes: row.notes ?? undefined, status: row.status,
  }))
  const snapshot = {
    revision: data.revision,
    state: {
      version: 1, profile: { displayName: data.display_name ?? '' }, isDemo: true,
      clockOffsetDays: data.clock_offset, reportQuestions: data.questions,
      observations, followUps,
      checkins: data.checkins.map((row) => ({
        id: row.id, createdAt: row.created_at, mobility: row.mobility_rating, energy: row.energy_rating,
        sleepQuality: row.sleep_quality, dailyFunctioning: row.daily_functioning, activity: row.activity_rating,
      })),
      preventive: data.preventive.map((row) => ({
        id: row.id, title: row.title, description: row.description, source: row.source,
        scheduledDate: row.scheduled_date ?? '', status: row.status, completedAt: row.completed_at ?? undefined,
      })),
      consultations: data.consultations.map((row) => ({
        id: row.id, date: row.date, professional: row.professional, observationIds: row.observation_ids, notes: row.notes,
      })),
    },
  }
  if (!isFictionalDemo(snapshot.state)) throw new Error('Invalid demo snapshot records')
  return { revision: snapshot.revision, state: snapshot.state }
}
