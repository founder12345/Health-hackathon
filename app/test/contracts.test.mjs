import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decodeDemo, encodeDemo } from '../src/lib/demo-contract.ts'
import { isFictionalDemo } from '../src/lib/demo-validation.ts'
import { mapObservations, reportFor, snapshotFor, summaryFor, toAnalyticsInput } from '../src/lib/longitudinal.ts'

const observation = {
  id: 'm1', regionId: 'lower-back', side: 'center', sensation: 'Ache', description: 'Fictional note',
  createdAt: '2026-10-19T15:00:00Z', updatedAt: '2026-10-21T15:00:00Z',
  onsetDate: '2026-10-18', intensity: 5, frequency: 'occasional', previousEpisodes: 'no',
  routineChanges: [], functionalImpact: 'mild', trend: 'unchanged', discussedWithProfessional: false,
  status: 'resolved', notes: [{ id: 'n1', createdAt: '2026-10-21T15:00:00Z', text: 'Fictional extra note' }],
}
const fulfilled = { id: 'f1', observationId: 'm1', scheduledAt: '2026-10-21T13:00:00Z', completedAt: '2026-10-21T15:00:00Z', status: 'completed', progression: 'resolved' }
const state = {
  version: 1, profile: { displayName: 'Alex' }, clockOffsetDays: 0, isDemo: true,
  observations: [observation], followUps: [fulfilled],
  checkins: [{ id: 'w1', createdAt: '2026-10-20T15:00:00Z', mobility: 1, sleepQuality: 5, energy: 3, dailyFunctioning: 4, activity: 3 }],
  preventive: [{ id: 'p1', title: 'Fictional action', description: '', source: 'Fictional', status: 'completed', scheduledDate: '2026-10-15', completedAt: '2026-10-22T13:00:00Z' }],
  consultations: [], reportQuestions: ['What should I record during the next check-in?'],
}
const now = new Date('2026-10-23T12:00:00Z')

test('demo rows round-trip through the snake-case database boundary', () => {
  const payload = encodeDemo(state)
  assert.equal(payload.observations[0].body_region_id, 'lower-back')
  assert.equal(payload.notes[0].observation_id, 'm1')
  assert.equal(payload.observations[0].status_recorded_at, null)
  assert.equal(payload.follow_ups[0].reported_intensity, null)
  assert.equal(payload.preventive[0].completed_at, state.preventive[0].completedAt)
  const { revision, state: decoded } = decodeDemo({ ...payload, revision: 3 })
  assert.equal(revision, 3)
  assert.deepEqual(encodeDemo(decoded), payload)
  assert.throws(() => decodeDemo({ revision: 3, observations: [] }), /Invalid demo snapshot/)
})

test('living records preserve missing scores and separate appointments from recorded completion dates', () => {
  const input = toAnalyticsInput(state)
  assert.equal(input.checkIns[0].discomfort, undefined)
  assert.equal(input.wellness[0].mobility, 0)
  assert.equal(input.wellness[0].sleepQuality, 10)
  assert.equal(input.observations[0].dailyFunctioning, undefined)
  const snapshot = snapshotFor(state, now)
  assert.equal(snapshot.followUps[0].status, 'resolved')
  assert.equal(snapshot.followUps[0].discomfort.trend, 'insufficient-data')
  assert.equal(snapshot.dashboard.followUpCompletion.completionRate, 1)
  assert.equal(snapshot.dashboard.periods.find((row) => row.periodStart === '2026-10-19').preventiveEngagementCount, 1)
  assert.equal(summaryFor(snapshot).sourceCount, 2)
  assert.equal(mapObservations(state, snapshot)[0].status, 'resolved')
})

test('manual statuses honor the cutoff without manufacturing a check-in', () => {
  const updated = {
    ...state, followUps: [],
    observations: [{ ...observation, statusRecordedAt: '2026-10-21T15:00:00Z' }],
  }
  assert.equal(snapshotFor(updated, new Date('2026-10-20T16:00:00Z')).followUps[0].status, 'unresolved')
  const later = snapshotFor(updated, now)
  assert.equal(later.followUps[0].status, 'resolved')
  assert.equal(later.timeline.length, 1)
})

test('report selection keeps recorded notes and questions with in-range observations', () => {
  const report = reportFor(state, now, ['lower-back'], 30)
  assert.deepEqual(report.timeline.map((row) => row.source), ['observation', 'check-in'])
  assert.equal(report.timeline[0].note, observation.description)
  assert.equal(report.timeline[1].discomfort, null)
  assert.deepEqual(report.questionsForHealthcareProfessional, state.reportQuestions)
  assert.deepEqual(reportFor(state, now, ['lower-back'], 1).timeline, [])
  assert.deepEqual(reportFor(state, now, ['neck'], 30).timeline, [])
})

test('calendar labels keep their date across local timezones and missing dates remain explicit', async () => {
  const { formatDate, relativeDays } = await import('../src/lib/dates.ts')
  assert.equal(formatDate('2026-10-19'), '19 Oct 2026')
  assert.equal(formatDate(''), 'Date unavailable')
  assert.equal(relativeDays('', now), 'date unavailable')
})

test('demo imports and API decoding reject malformed nested records and broken references', () => {
  assert.equal(isFictionalDemo(state), true)
  assert.equal(isFictionalDemo({ ...state, isDemo: false }), false)
  assert.equal(isFictionalDemo({ ...state, observations: [observation, observation] }), false)
  assert.equal(isFictionalDemo({ ...state, followUps: [{ ...fulfilled, observationId: 'missing' }] }), false)
  assert.equal(isFictionalDemo({ ...state, followUps: [{ ...fulfilled, completedAt: '2026-02-31' }] }), false)
  assert.equal(isFictionalDemo({ ...state, checkins: [{ ...state.checkins[0], activity: '5' }] }), false)
  const payload = encodeDemo(state)
  assert.throws(() => decodeDemo({
    ...payload, revision: 1, notes: [{ ...payload.notes[0], created_at: 'invalid' }],
  }), /Invalid demo snapshot records/)
  assert.throws(() => decodeDemo({
    ...payload, revision: 1, questions: [5],
  }), /Invalid demo snapshot records/)
  assert.throws(() => decodeDemo({
    ...payload, revision: 1, follow_ups: [{ ...payload.follow_ups[0], completed_at: null }],
  }), /Invalid demo snapshot records/)
})

test('legacy status inference ignores conflicting latest responses in either order', () => {
  const current = { ...observation, updatedAt: '2026-10-22T15:00:00Z' }
  const contrary = { ...fulfilled, id: 'f2', progression: 'improved', completedAt: '2026-10-21T17:00:00+02:00' }
  const left = snapshotFor({ ...state, observations: [current], followUps: [fulfilled, contrary] }, now)
  const right = snapshotFor({ ...state, observations: [current], followUps: [contrary, fulfilled] }, now)
  assert.equal(left.followUps[0].status, 'unresolved')
  assert.equal(right.followUps[0].status, left.followUps[0].status)
  assert.deepEqual(right.followUps[0].statusConflictsAt, ['2026-10-21T15:00:00.000Z'])
  const explicit = snapshotFor({ ...state, observations: [{ ...current, statusRecordedAt: current.updatedAt }],
    followUps: [contrary, fulfilled] }, now)
  assert.equal(explicit.followUps[0].status, 'resolved')
})
