import {
  buildAIContext, buildLongitudinalSnapshot, generateConsultationReport,
  type AnalyticsInput, type Granularity, type LongitudinalSnapshot, type ScoreComparison,
} from '../../longevity-engine/src/index.ts'
import { timestamp } from '../../longevity-engine/src/records.ts'
import type { AppState, HealthObservation, Progression, Trend } from './types.ts'

const responseTrend: Record<Exclude<Progression, 'resolved'>, Trend> = {
  improved: 'improving', unchanged: 'unchanged', worsened: 'worsening',
}

// Expand the UI's 1–5 scale for the engine. Keep qualitative daily impact in the report.
const toEngineScore = (value: number) => Number.isInteger(value) && value >= 1 && value <= 5 ? (value - 1) * 2.5 : null
export const toCheckinScale = (value: number) => value / 2.5 + 1

export function toAnalyticsInput(state: AppState): AnalyticsInput {
  const responses = state.followUps.filter((row) => row.status === 'completed' && row.completedAt)
  const observationTimes = new Map(state.observations.map((row) => [row.id, timestamp(row.createdAt)]))
  const latestStatus = new Map<string, { time: number; resolved: boolean; conflicting: boolean }>()
  for (const response of responses) {
    const time = timestamp(response.completedAt)
    const observed = observationTimes.get(response.observationId)
    if (!response.progression || time === null || observed == null || time < observed) continue
    const resolved = response.progression === 'resolved'
    const latest = latestStatus.get(response.observationId)
    if (!latest || time > latest.time) latestStatus.set(response.observationId, { time, resolved, conflicting: false })
    else if (time === latest.time && latest.resolved !== resolved) latest.conflicting = true
  }
  return {
    observations: state.observations.map((row) => {
      const current = row.status === 'resolved' ? 'resolved' : 'unresolved'
      const latest = latestStatus.get(row.id)
      const updated = timestamp(row.updatedAt)
      const inferredStatusAt = !latest
        ? current === 'resolved' ? row.updatedAt : undefined
        : !latest.conflicting && updated !== null && updated > latest.time && latest.resolved !== (current === 'resolved')
          ? row.updatedAt : undefined
      const recordedStatusAt = row.statusRecordedAt ?? inferredStatusAt
      return {
        id: row.id, bodyRegion: row.regionId, symptom: row.sensation, observedAt: row.createdAt,
        discomfort: row.intensity, reportedOnsetAt: row.onsetDate, reportedFrequency: row.frequency,
        recordedStatus: recordedStatusAt ? { recordedAt: recordedStatusAt, status: current } : undefined,
        reportedTrend: row.initialTrend !== undefined ? row.initialTrend : (latest ? null : row.trend),
        note: row.description,
      }
    }),
    checkIns: responses.map((row) => ({
      id: row.id, observationId: row.observationId, recordedAt: row.completedAt!,
      discomfort: row.intensity, note: row.notes,
      status: row.progression ? (row.progression === 'resolved' ? 'resolved' : 'unresolved') : null,
      reportedTrend: row.progression && row.progression !== 'resolved' ? responseTrend[row.progression] : null,
    })),
    reminders: state.followUps.map((row) => ({
      id: row.id, observationId: row.observationId, scheduledFor: row.scheduledAt,
      status: row.status === 'scheduled' ? 'pending' : row.status === 'skipped' ? 'cancelled' : 'completed',
      completedAt: row.completedAt, cancelledAt: row.cancelledAt,
    })),
    wellness: state.checkins.map((row) => ({
      id: row.id, recordedAt: row.createdAt, mobility: toEngineScore(row.mobility), energy: toEngineScore(row.energy),
      sleepQuality: toEngineScore(row.sleepQuality), dailyFunctioning: toEngineScore(row.dailyFunctioning),
    })),
    preventiveEngagements: state.preventive.flatMap((row) => row.status === 'completed' && row.completedAt
      ? [{ id: row.id, recordedAt: row.completedAt }] : []),
  }
}

export function snapshotFor(state: AppState, now: Date, granularity: Granularity = 'weekly') {
  return buildLongitudinalSnapshot(toAnalyticsInput(state), now.toISOString(), { granularity })
}

export function reportFor(state: AppState, now: Date, regions: string[], days: number) {
  const input = toAnalyticsInput(state)
  const cutoff = now.getTime() - days * 86_400_000
  return generateConsultationReport({
    observations: input.observations.filter((row) => Date.parse(row.observedAt) >= cutoff),
    checkIns: input.checkIns,
  }, now.toISOString(), { bodyRegions: regions, questions: state.reportQuestions })
}

export function mapObservations(state: AppState, snapshot: LongitudinalSnapshot): HealthObservation[] {
  const rows = new Map(state.observations.map((row) => [row.id, row]))
  return snapshot.followUps.flatMap((row) => {
    const observation = rows.get(row.observationId)
    if (!observation) return []
    const latest = row.history.at(-1)!
    const reports = new Set(row.history.filter((event) => event.recordedAt === latest.recordedAt && event.reportedTrend)
      .map((event) => event.reportedTrend))
    return [{
      ...observation,
      status: row.status === 'resolved' ? 'resolved' : reports.size === 1 && reports.has('improving') ? 'improving' : 'active',
    }]
  })
}

export const discomfortText = (score: ScoreComparison) =>
  score.change === null ? 'Insufficient comparable discomfort ratings.' : `Reported discomfort: ${score.baseline}/10 → ${score.latest}/10.`

export function summaryFor(snapshot: LongitudinalSnapshot, context = buildAIContext(snapshot)) {
  const active = snapshot.followUps.filter((row) => row.status === 'unresolved').length
  const overview = snapshot.followUps.length
    ? `${snapshot.followUps.length} recorded observations · ${active} open · ${snapshot.recurring.length} recurring concerns.`
    : 'No observations recorded yet.'
  // Catalog entries contain only fixed copy, region IDs, and calculated numbers.
  const patterns = context.recurring.map((row) => ({
    regionId: row.bodyRegion,
    symptom: row.symptom,
    sentence: `${row.observationCount} observations in this region for a recurring concern. ${discomfortText(row.discomfort)}`,
  }))
  const functional = ([
    ['mobility', 'Mobility'], ['sleepQuality', 'Sleep quality'], ['energy', 'Energy'], ['dailyFunctioning', 'Everyday tasks'],
  ] as const).flatMap(([key, label]) => {
    const trend = context.functionalHealth.trends[key]
    return trend.change === null ? [] : [`${label}: ${toCheckinScale(trend.baseline!).toFixed(1)}/5 → ${toCheckinScale(trend.latest!).toFixed(1)}/5 across recorded periods.`]
  })
  const missing = [
    ...(context.limitations.observationsWithoutCheckIns ? [`${context.limitations.observationsWithoutCheckIns} observations have no recorded follow-up response.`] : []),
    ...(context.limitations.observationsWithStatusConflicts ? ['Some follow-ups contain conflicting reported statuses.'] : []),
    ...(context.functionalHealth.trends.dailyFunctioning.change === null ? ['Everyday functioning needs at least two recorded periods for comparison.'] : []),
  ]
  return { overview, patterns, functional, missing, sourceCount: snapshot.timeline.length }
}
