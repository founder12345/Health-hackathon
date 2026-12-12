import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  aggregateLongevity, calculateFollowUpCompletion, compareFollowUps,
  generateConsultationReport, organizeFollowUps, recognizePatterns,
} from '../dist/index.js';

const demo = JSON.parse(readFileSync(new URL('../examples/input.json', import.meta.url), 'utf8'));
const { input, asOf } = demo;
const empty = { observations: [] };

test('all entry points handle empty input and reject invalid cutoff dates', () => {
  assert.deepEqual(recognizePatterns(empty, asOf), []);
  assert.deepEqual(compareFollowUps(empty, asOf), []);
  assert.deepEqual(aggregateLongevity(empty, 'weekly', asOf), []);
  assert.deepEqual(generateConsultationReport(empty, asOf), {
    source: 'patient-reported', asOf: '2026-12-12T18:00:00.000Z',
    selectedBodyRegions: [], regions: [], timeline: [], questionsForHealthcareProfessional: [],
  });
  assert.deepEqual(organizeFollowUps([], asOf), { upcoming: [], due: [], completed: [], cancelled: [] });
  assert.deepEqual(calculateFollowUpCompletion([], asOf), {
    completedCount: 0, dueCount: 0, upcomingCount: 0, cancelledCount: 0, completionRate: null,
  });
  const calls = [
    () => recognizePatterns(empty, '2026-02-29'),
    () => compareFollowUps(empty, 'yesterday'),
    () => aggregateLongevity(empty, 'yearly', '2026-12-01T10:00:00'),
    () => generateConsultationReport(empty, '2026-12-01T24:00:00Z'),
    () => organizeFollowUps([], '2026-04-31'),
    () => calculateFollowUpCompletion([], ''),
  ];
  for (const call of calls) assert.throws(call, RangeError);
});

test('patterns count distinct observations by region and symptom, with elapsed whole days', () => {
  const [back, shoulders] = recognizePatterns(input, asOf);
  assert.deepEqual({
    bodyRegion: back.bodyRegion, symptom: back.symptom,
    count: back.observationCount, recurring: back.isRecurring, elapsed: back.daysSinceFirstObservation,
    first: back.firstObservedAt, last: back.latestObservedAt, unresolved: back.unresolvedObservationIds,
  }, {
    bodyRegion: 'Lower back', symptom: 'Discomfort', count: 2, recurring: true, elapsed: 17,
    first: '2026-11-25T00:00:00.000Z', last: '2026-12-07T00:00:00.000Z', unresolved: ['obs-2'],
  });
  assert.deepEqual(back.discomfort, { baseline: 6, latest: 5, change: -1, trend: 'improving' });
  assert.deepEqual(back.dailyFunctioning, { baseline: 5, latest: 6, change: 1, trend: 'improving' });
  assert.equal(shoulders.isRecurring, false);
  assert.equal(shoulders.discomfort.trend, 'insufficient-data');
  assert.equal(shoulders.dailyFunctioning.baseline, null);
});

test('patterns normalize labels by case and whitespace without combining distinct symptoms or regions', () => {
  const original = input.observations[0];
  const variations = [
    original,
    { ...original, id: 'later', bodyRegion: ' lower BACK ', symptom: ' DISCOMFORT ' },
    { ...original, id: 'other-symptom', symptom: 'Stiffness' },
    { ...original, id: 'other-region', bodyRegion: 'Upper back' },
  ];
  assert.deepEqual(recognizePatterns({ observations: variations }, asOf).map((pattern) => pattern.observationCount), [2, 1, 1]);
});

test('follow-up comparisons use the original and the latest scored check-in for each metric', () => {
  const [resolved, unresolved, single] = compareFollowUps(input, asOf);
  assert.equal(resolved.status, 'resolved');
  assert.deepEqual(resolved.history.map((entry) => entry.id), ['obs-1', 'check-1', 'check-2']);
  assert.deepEqual(resolved.discomfort, { baseline: 6, latest: 0, change: -6, trend: 'improving' });
  assert.equal(resolved.dailyFunctioning.change, 4);
  assert.equal(unresolved.status, 'unresolved');
  assert.equal(unresolved.discomfort.trend, 'worsening');
  assert.equal(unresolved.dailyFunctioning.trend, 'worsening');
  assert.equal(unresolved.history[1].reportedTrend, 'worsening');
  assert.deepEqual(single.discomfort, { baseline: 2, latest: null, change: null, trend: 'insufficient-data' });
});

test('status changes follow the last explicit response and qualitative answers remain visible', () => {
  const checkIns = [
    ...input.checkIns,
    { id: 'reopen', observationId: 'obs-1', recordedAt: '2026-12-04', status: 'unresolved', dailyFunctioning: 9 },
    { id: 'qualitative', observationId: 'obs-1', recordedAt: '2026-12-05', reportedTrend: 'unchanged' },
    { id: 'equal', observationId: 'obs-2', recordedAt: '2026-12-11', discomfort: 4 },
    { id: 'missing-original', observationId: 'obs-3', recordedAt: '2026-12-11', dailyFunctioning: 6 },
  ];
  const [reopened, unchanged, missing] = compareFollowUps({ ...input, checkIns }, asOf);
  assert.equal(reopened.status, 'unresolved');
  assert.equal(reopened.discomfort.latest, 0);
  assert.equal(reopened.history.at(-1).reportedTrend, 'unchanged');
  assert.deepEqual(unchanged.discomfort, { baseline: 4, latest: 4, change: 0, trend: 'unchanged' });
  assert.equal(unchanged.dailyFunctioning.latest, 6);
  assert.deepEqual(missing.dailyFunctioning, { baseline: null, latest: 6, change: null, trend: 'insufficient-data' });
});

test('normalization filters bad dates, duplicates, unknown links and future or pre-observation events', () => {
  const original = input.observations[0];
  const response = input.checkIns[0];
  const data = Object.freeze({
    observations: Object.freeze([
      Object.freeze({ ...original, observedAt: '2026-11-31' }),
      Object.freeze(original),
      Object.freeze({ ...original, discomfort: 10 }),
      { id: 'missing-labels', observedAt: '2026-11-20' },
      { ...original, id: 'no-data', observedAt: '2026-12-01', discomfort: -1, dailyFunctioning: 11 },
      { ...original, id: 'future', observedAt: '2026-12-13' },
    ]),
    checkIns: Object.freeze([
      { ...response, recordedAt: '2026-11-24' },
      response,
      { ...response, discomfort: 10 },
      { ...response, id: 'orphan', observationId: 'other' },
      { ...response, id: 'invalid', recordedAt: '2026-11-28T15:00:00' },
      { ...response, id: 'future', recordedAt: '2026-12-12T18:00:01Z' },
      { ...response, observationId: 'no-data', recordedAt: '2026-12-03', discomfort: Number.NaN },
    ]),
  });
  const [first, second] = compareFollowUps(data, asOf);
  assert.equal(compareFollowUps(data, asOf).length, 2);
  assert.deepEqual(first.history.map(({ id, discomfort }) => [id, discomfort]), [['obs-1', 6], ['check-1', 2]]);
  assert.deepEqual(second.history.map(({ id, discomfort }) => [id, discomfort]), [['no-data', null], ['check-1', null]]);
  assert.equal(second.dailyFunctioning.baseline, null);
  assert.equal(recognizePatterns(data, asOf)[0].observationCount, 2);
});

test('reminders retain user-selected times and distinguish due, completed, cancelled and upcoming', () => {
  const [past, due, upcoming] = input.reminders;
  const reminders = [
    upcoming, due, past, { ...due, scheduledFor: '2026-12-11' },
    { ...due, id: 'cancelled', status: 'cancelled' },
    { ...due, id: 'bad-date', scheduledFor: '2026-12-32' },
    { ...due, id: 'missing-completed-at', status: 'completed' },
    { ...due, id: 'future-completion', status: 'completed', completedAt: '2026-12-13' },
    { ...due, id: 'offset', scheduledFor: '2026-12-12T21:00:00+03:00' },
  ];
  const groups = organizeFollowUps(reminders, asOf);
  assert.deepEqual(groups.due.map(({ id }) => id), ['rem-2', 'missing-completed-at', 'future-completion', 'offset']);
  assert.equal(groups.due.at(-1).scheduledFor, '2026-12-12T18:00:00.000Z');
  assert.deepEqual(groups.completed.map(({ id }) => id), ['rem-1']);
  assert.equal(groups.completed[0].completedAt, '2026-11-28T00:00:00.000Z');
  assert.deepEqual(groups.upcoming.map(({ id }) => id), ['rem-3']);
  assert.deepEqual(groups.cancelled.map(({ id }) => id), ['cancelled']);
  assert.deepEqual(calculateFollowUpCompletion(reminders, asOf), {
    completedCount: 1, dueCount: 4, upcomingCount: 1, cancelledCount: 1, completionRate: 0.2,
  });
  assert.equal(calculateFollowUpCompletion([upcoming], asOf).completionRate, null);
});

test('analytics count observations and activities, keep samples per metric and use scheduled reminder cohorts', () => {
  const [nov, dec] = aggregateLongevity(input, 'monthly', asOf);
  assert.deepEqual([nov.periodStart, dec.periodStart], ['2026-11-01', '2026-12-01']);
  assert.deepEqual([nov.observationCount, nov.checkInCount, nov.preventiveEngagementCount], [1, 1, 0]);
  assert.deepEqual([dec.observationCount, dec.checkInCount, dec.preventiveEngagementCount], [2, 2, 1]);
  assert.deepEqual(nov.wellness, {
    mobility: { average: 7, sampleCount: 1 }, energy: { average: 6, sampleCount: 1 },
    sleepQuality: { average: 8, sampleCount: 1 }, physicalComfort: { average: 7, sampleCount: 1 },
    dailyFunctioning: { average: 6.5, sampleCount: 2 },
  });
  assert.deepEqual(dec.wellness.sleepQuality, { average: null, sampleCount: 0 });
  assert.deepEqual(dec.wellness.dailyFunctioning, { average: 22 / 3, sampleCount: 3 });
  assert.deepEqual(nov.followUps, { completedCount: 1, dueCount: 0, cancelledCount: 0, completionRate: 1 });
  assert.deepEqual(dec.followUps, { completedCount: 0, dueCount: 1, cancelledCount: 0, completionRate: 0 });
});

test('weekly and yearly aggregation support sparse data and UTC calendar boundaries', () => {
  const data = {
    observations: [],
    wellness: [
      { id: 'a', recordedAt: '2027-01-04T00:30:00+01:00', mobility: 0, sleepQuality: '8' },
      { id: 'b', recordedAt: '2026-01-01', energy: 7 },
      { id: 'c', recordedAt: '2027-01-04', mobility: 10, dailyFunctioning: 8 },
      { id: 'c', recordedAt: '2027-01-04', mobility: 8 },
      { id: 'future', recordedAt: '2027-01-05', mobility: 4 },
      { id: 'bad', recordedAt: '2027-02-29', mobility: 4 },
    ],
    preventiveEngagements: [
      { id: 'a', recordedAt: '2027-01-04' }, { id: 'a', recordedAt: '2027-01-03' },
      { id: 'invalid', recordedAt: '2027-04-31' },
    ],
  };
  const date = '2027-01-04';
  const weeks = aggregateLongevity(data, 'weekly', date);
  assert.deepEqual(weeks.map(({ periodStart }) => periodStart), ['2025-12-29', '2026-12-28', '2027-01-04']);
  assert.deepEqual(weeks[1].wellness.mobility, { average: 0, sampleCount: 1 });
  assert.deepEqual(weeks[1].wellness.sleepQuality, { average: null, sampleCount: 0 });
  assert.equal(weeks[2].preventiveEngagementCount, 1);
  assert.deepEqual(weeks[2].wellness.dailyFunctioning, { average: 8, sampleCount: 1 });
  const years = aggregateLongevity(data, 'yearly', date);
  assert.deepEqual(years.map(({ periodStart }) => periodStart), ['2026-01-01', '2027-01-01']);
  assert.deepEqual(years[1].wellness.mobility, { average: 5, sampleCount: 2 });
});

test('analytics exclude orphan and pre-observation reminders and show late completion in its original cohort', () => {
  const rem = input.reminders[0];
  const data = {
    ...input,
    reminders: [
      { ...rem, id: 'orphan', observationId: 'missing' },
      { ...rem, id: 'early', scheduledFor: '2026-11-01' },
      { ...rem, id: 'late', completedAt: '2026-12-05' },
      { ...rem, id: 'cancel', status: 'cancelled' },
      { ...rem, id: 'upcoming', scheduledFor: '2027-01-01', status: 'pending' },
    ],
  };
  assert.deepEqual(aggregateLongevity(data, 'monthly', '2026-12-01')[0].followUps, {
    completedCount: 0, dueCount: 1, cancelledCount: 1, completionRate: 0,
  });
  const points = aggregateLongevity(data, 'monthly', asOf);
  assert.deepEqual(points.map(({ periodStart }) => periodStart), ['2026-11-01', '2026-12-01']);
  assert.deepEqual(points[0].followUps, { completedCount: 1, dueCount: 0, cancelledCount: 1, completionRate: 1 });
  assert.equal(points[1].followUps.completionRate, null);
});

test('consultation report preserves selected regions, self-reported context and user questions', () => {
  const report = generateConsultationReport(input, asOf, {
    bodyRegions: [' lower back ', 'Lower Back', 'Knees'],
    questions: [' What details should I record? ', 'What details should I record?', ' '],
  });
  assert.equal(report.source, 'patient-reported');
  assert.deepEqual(report.selectedBodyRegions, ['lower back', 'Knees']);
  assert.deepEqual(report.questionsForHealthcareProfessional, ['What details should I record?']);
  const [back, emptyRegion] = report.regions;
  assert.equal(back.patterns[0].observationCount, 2);
  assert.equal(back.observations[0].reportedOnsetAt, '2026-11-24T00:00:00.000Z');
  assert.equal(back.observations[0].reportedFrequency, 'Occasional');
  assert.equal(back.observations[0].history.at(-1).note, 'Could get up from a desk comfortably.');
  assert.equal(back.observations[1].dailyFunctioning.change, -1);
  assert.deepEqual(emptyRegion, { bodyRegion: 'Knees', patterns: [], observations: [] });
  assert.equal(report.regions.some(({ bodyRegion }) => bodyRegion === 'Shoulders'), false);
  assert.deepEqual(generateConsultationReport(input, asOf, { bodyRegions: [] }).regions, []);
  assert.deepEqual(generateConsultationReport(input, asOf).selectedBodyRegions, ['Lower back', 'Shoulders']);
});
