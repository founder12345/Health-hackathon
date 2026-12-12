import { timestamp } from '../../longevity-engine/src/records.ts'
import { REGIONS } from './regions.ts'
import type { AppState } from './types.ts'

type Row = Record<string, unknown>
const object = (value: unknown): value is Row => typeof value === 'object' && value !== null && !Array.isArray(value)
const text = (value: unknown): value is string => typeof value === 'string'
const id = (value: unknown): value is string => text(value) && value.trim().length > 0
const date = (value: unknown) => timestamp(value) !== null
const integer = (value: unknown, min: number, max: number) =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
const oneOf = (value: unknown, ...values: string[]) => text(value) && values.includes(value)
const optional = (value: unknown, validate: (value: unknown) => boolean) => value === undefined || validate(value)
const texts = (value: unknown) => Array.isArray(value) && value.every(text)
const regionIds = new Set(REGIONS.map((region) => region.id))
const impact = (value: unknown) => oneOf(value, 'none', 'mild', 'moderate', 'severe')
const trend = (value: unknown) => oneOf(value, 'improving', 'unchanged', 'worsening')

function rows(value: unknown, validate: (row: Row) => boolean): value is Array<Row & { id: string }> {
  if (!Array.isArray(value)) return false
  const seen = new Set<string>()
  return value.every((row) => {
    if (!object(row) || !id(row.id) || seen.has(row.id) || !validate(row)) return false
    seen.add(row.id)
    return true
  })
}

export function isFictionalDemo(value: unknown): value is AppState {
  if (!object(value) || value.version !== 1 || value.isDemo !== true || !object(value.profile) ||
      !text(value.profile.displayName) || !integer(value.clockOffsetDays, 0, 3650) || !texts(value.reportQuestions) ||
      !rows(value.observations, (row) =>
        text(row.regionId) && regionIds.has(row.regionId) && oneOf(row.side, 'left', 'right', 'both', 'center') &&
        id(row.sensation) && text(row.description) && (row.onsetDate === '' || date(row.onsetDate)) &&
        date(row.createdAt) && date(row.updatedAt) && integer(row.intensity, 0, 10) &&
        oneOf(row.frequency, 'constant', 'occasional') && oneOf(row.previousEpisodes, 'yes', 'no', 'unsure') &&
        texts(row.routineChanges) && impact(row.functionalImpact) && trend(row.trend) &&
        (row.initialTrend === null || optional(row.initialTrend, trend)) && optional(row.statusRecordedAt, date) &&
        typeof row.discussedWithProfessional === 'boolean' && oneOf(row.status, 'active', 'improving', 'resolved') &&
        rows(row.notes, (note) => text(note.text) && date(note.createdAt)))) return false

  const observationIds = new Set(value.observations.map((observation) => observation.id))
  const observationReference = (value: unknown) => text(value) && observationIds.has(value)
  return rows(value.followUps, (row) =>
    observationReference(row.observationId) && date(row.scheduledAt) &&
    oneOf(row.status, 'scheduled', 'completed', 'skipped') &&
    (row.status === 'completed' ? date(row.completedAt) : row.completedAt === undefined) &&
    optional(row.cancelledAt, date) && optional(row.intensity, (value) => integer(value, 0, 10)) &&
    optional(row.progression, (value) => oneOf(value, 'resolved', 'improved', 'unchanged', 'worsened')) &&
    optional(row.functionalImpact, impact) && optional(row.notes, text)) &&
    rows(value.checkins, (row) => date(row.createdAt) &&
      [row.mobility, row.energy, row.sleepQuality, row.dailyFunctioning, row.activity].every((rating) => integer(rating, 1, 5))) &&
    rows(value.preventive, (row) => id(row.title) && text(row.description) && text(row.source) &&
      (row.scheduledDate === '' || date(row.scheduledDate)) && oneOf(row.status, 'planned', 'completed') &&
      optional(row.completedAt, date)) &&
    rows(value.consultations, (row) => date(row.date) && text(row.professional) && text(row.notes) &&
      Array.isArray(row.observationIds) && row.observationIds.every(observationReference))
}
