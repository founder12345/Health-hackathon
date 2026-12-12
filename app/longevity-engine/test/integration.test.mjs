import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  aggregateLongevity, buildAIContext, buildLongitudinalSnapshot, calculateFollowUpCompletion, compareFollowUps,
  generateConsultationReport, organizeFollowUps, recognizePatterns,
} from '@signal/longevity-engine';
import { demoProfiles } from '@signal/longevity-engine/demo';

const asOf = '2026-12-12';
const observation = { id: 'm1', bodyRegion: 'Lower back', symptom: 'Discomfort', observedAt: '2026-12-03', discomfort: 4, dailyFunctioning: 8 };
const base = { observations: [observation] };

test('malformed public arguments fail explicitly and null optional collections behave like omissions', () => {
  for (const invalid of [null, [], 'invalid', {}]) {
    assert.throws(() => recognizePatterns(invalid, asOf), TypeError);
    assert.throws(() => compareFollowUps(invalid, asOf), TypeError);
    assert.throws(() => generateConsultationReport(invalid, asOf), TypeError);
    assert.throws(() => aggregateLongevity(invalid, 'weekly', asOf), TypeError);
    assert.throws(() => buildLongitudinalSnapshot(invalid, asOf), TypeError);
  }
  assert.throws(() => compareFollowUps({ ...base, checkIns: {} }, asOf), /checkIns must be an array/);
  assert.throws(() => organizeFollowUps({}, asOf), /reminders must be an array/);
  assert.throws(() => calculateFollowUpCompletion('', asOf), /reminders must be an array/);
  assert.throws(() => aggregateLongevity({ ...base, wellness: false }, 'monthly', asOf), /wellness must be an array/);
  assert.throws(() => aggregateLongevity({ ...base, preventiveEngagements: 'x' }, 'weekly', asOf), /preventiveEngagements must be an array/);
  assert.throws(() => aggregateLongevity(base, 'daily', asOf), /granularity/);
  assert.throws(() => buildLongitudinalSnapshot(base, asOf, { granularity: 'daily' }), /granularity/);
  assert.throws(() => buildLongitudinalSnapshot(base, asOf, null), /snapshot options/);
  assert.throws(() => generateConsultationReport(base, asOf, { questions: 'text' }), /questions must be an array/);
  assert.throws(() => generateConsultationReport(base, asOf, { bodyRegions: 'Lower back' }), /bodyRegions must be an array/);
  const optional = { ...base, checkIns: null, reminders: null, wellness: null, preventiveEngagements: null };
  assert.deepEqual(buildLongitudinalSnapshot(optional, asOf), buildLongitudinalSnapshot(base, asOf));
  assert.deepEqual(compareFollowUps({ observations: [null, 3, 'bad', observation] }, asOf), compareFollowUps(base, asOf));
});

test('same UTC instant with conflicting statuses or scores yields no invented change', () => {
  const checkIns = [
    { id: 'u', observationId: 'm1', recordedAt: '2026-12-07T06:00:00+02:00', status: 'unresolved', reportedTrend: 'worsening', discomfort: 7, dailyFunctioning: 6 },
    { id: 'r', observationId: 'm1', recordedAt: '2026-12-07T04:00:00Z', status: 'resolved', reportedTrend: 'improving', discomfort: 1, dailyFunctioning: 6 },
    { id: 'prior', observationId: 'm1', recordedAt: '2026-12-04', status: 'resolved', discomfort: 3 },
  ];
  for (const responses of [checkIns, [...checkIns].reverse()]) {
    const snapshot = buildLongitudinalSnapshot({ ...base, checkIns: responses }, asOf);
    const [result] = snapshot.followUps;
    assert.equal(result.status, 'resolved');
    assert.deepEqual(result.statusConflictsAt, ['2026-12-07T04:00:00.000Z']);
    assert.deepEqual(result.discomfort, { baseline: 4, latest: null, change: null, trend: 'insufficient-data' });
    assert.equal(result.dailyFunctioning.change, -2);
    assert.equal(snapshot.bodyMap[0].reportedTrend, null);
    assert.equal(snapshot.bodyMap[0].resolvedCount, 1);
    assert.equal(snapshot.bodyMap[0].observationsWithStatusConflicts, 1);
    assert.equal(buildAIContext(snapshot).limitations.observationsWithStatusConflicts, 1);
    assert.equal(result.history.length, 4);
  }
  const later = { id: 'later', observationId: 'm1', recordedAt: '2026-12-08', status: 'unresolved', discomfort: 8 };
  assert.equal(compareFollowUps({ ...base, checkIns: [later, ...checkIns] }, asOf)[0].status, 'unresolved');
});

test('same timestamp can count as recurrence with insufficient evidence of numeric progression', () => {
  const other = { ...observation, id: 'm2', discomfort: 9 };
  const sameDay = { id: 'same-day', observationId: 'm1', recordedAt: '2026-12-03', discomfort: 3 };
  const data = { observations: [other, observation], checkIns: [sameDay] };
  const [recurring] = recognizePatterns(data, asOf);
  assert.equal(recurring.isRecurring, true);
  assert.deepEqual(recurring.discomfort, { baseline: null, latest: null, change: null, trend: 'insufficient-data' });
  assert.equal(recurring.dailyFunctioning.baseline, 8);
  assert.equal(recurring.dailyFunctioning.latest, null);
  const original = compareFollowUps(data, asOf).find((row) => row.observationId === 'm1');
  assert.equal(original.discomfort.trend, 'insufficient-data');
  assert.equal(original.history.length, 2);
});

test('reminders expose only public fields and respect cancellation and completion cutoffs', () => {
  const pending = { id: 'nominal', observationId: 'm1', scheduledFor: '2026-12-05', status: 'pending', privateBackendProperty: 'unexpected' };
  const cancelled = { ...pending, id: 'cancelled', status: 'cancelled', cancelledAt: '2026-12-07T23:00:00-03:00' };
  const invalid = { ...pending, id: 'early-completion', status: 'completed', completedAt: '2026-12-01' };
  const orphan = { ...pending, id: 'orphan', observationId: 'unknown' };
  const invalidCancellation = { ...cancelled, id: 'bad-cancellation-date', cancelledAt: 'invalid' };
  const upcoming = { ...pending, id: 'upcoming', scheduledFor: '2026-12-15' };
  assert.deepEqual(organizeFollowUps([pending], asOf).due, [{
    id: 'nominal', observationId: 'm1', scheduledFor: '2026-12-05T00:00:00.000Z', status: 'pending', completedAt: null,
  }]);
  assert.equal(organizeFollowUps([cancelled], '2026-12-08T01:59:59Z').due.length, 1);
  assert.equal(organizeFollowUps([cancelled], '2026-12-08T02:00:00Z').cancelled[0].cancelledAt, '2026-12-08T02:00:00.000Z');
  const snapshot = buildLongitudinalSnapshot({ ...base, reminders: [pending, cancelled, invalid, orphan, invalidCancellation, upcoming] }, asOf);
  assert.deepEqual(snapshot.dashboard.followUpCompletion, {
    completedCount: 0, dueCount: 3, upcomingCount: 1, cancelledCount: 1, completionRate: 0,
  });
  assert.equal(snapshot.dashboard.periods[0].followUps.dueCount, 3);
  assert.equal(snapshot.dashboard.periods[0].followUps.cancelledCount, 1);
});

test('snapshot and stand-alone functions agree on calculations, report chronology and selected notes', () => {
  const [profile] = demoProfiles;
  const { input, options, asOf } = profile;
  const shoulder = {
    id: 'r1', bodyRegion: 'Shoulders', symptom: 'Stiffness',
    observedAt: '2026-11-03T08:00:00+02:00', note: 'Outside the selected region.',
  };
  const data = { ...input, observations: [shoulder, ...input.observations.toReversed()], checkIns: input.checkIns.toReversed() };
  const snapshot = buildLongitudinalSnapshot(data, asOf, options);
  assert.deepEqual(snapshot.followUps, compareFollowUps(data, asOf));
  assert.deepEqual(snapshot.recurring, recognizePatterns(data, asOf).filter((row) => row.isRecurring));
  assert.deepEqual(snapshot.dashboard.periods, aggregateLongevity(data, options.granularity, asOf));
  assert.deepEqual(snapshot.consultationReport, generateConsultationReport(data, asOf, options.consultation));
  assert.deepEqual(snapshot.timeline.map((row) => row.id), [
    'a-back-1', 'a-check-1', 'r1', 'a-back-2', 'a-back-3', 'a-back-4', 'a-check-4',
  ]);
  assert.equal(snapshot.consultationReport.timeline.some((row) => row.id === 'r1'), false);
  assert.equal(snapshot.consultationReport.timeline.find((row) => row.id === 'a-back-3').note, input.observations[2].note);
  assert.equal(snapshot.consultationReport.source, 'patient-reported');
  assert.equal(snapshot.bodyMap.find((row) => row.bodyRegion === 'Lower back').reportedTrend, 'worsening');
  assert.equal(snapshot.bodyMap.find((row) => row.bodyRegion === 'Shoulders').reportedTrend, null);
  assert.deepEqual(snapshot.wellnessSources['2026-11-02'], [
    { source: 'check-in', id: 'a-check-1', observationId: 'a-back-1' },
  ]);
});

test('all fictional demo profiles exercise distinct outputs and functional trends require multiple populated periods', () => {
  assert.deepEqual(demoProfiles.map(({ id, fictional, age }) => [id, fictional, age]), [
    ['A', true, 45], ['B', true, 39], ['C', true, 52],
  ]);
  const [a, b, c] = demoProfiles.map(({ input, asOf, options }) => buildLongitudinalSnapshot(input, asOf, options));
  assert.equal(a.recurring[0].observationCount, 4);
  assert.equal(a.recurring[0].daysSinceFirstObservation, 43);
  assert.equal(a.recurring[0].dailyFunctioning.trend, 'worsening');
  assert.deepEqual(b.followUps.map((row) => [row.status, row.discomfort.trend]), [
    ['resolved', 'improving'], ['resolved', 'improving'],
  ]);
  assert.equal(b.dashboard.followUpCompletion.completionRate, 1);
  assert.equal(c.dashboard.periods.length, 6);
  assert.equal(c.dashboard.periods.reduce((sum, period) => sum + period.preventiveEngagementCount, 0), 2);
  assert.deepEqual(c.dashboard.functionalTrends.mobility, {
    baseline: 5, latest: 7, change: 2, trend: 'improving',
    firstPeriod: '2026-07-01', latestPeriod: '2026-12-01', populatedPeriods: 6,
  });
  assert.equal(c.dashboard.functionalTrends.sleepQuality.change, 2);
  assert.equal(c.dashboard.functionalTrends.energy.change, 2);
  assert.equal(c.dashboard.functionalTrends.dailyFunctioning.change, 2);
  assert.deepEqual(buildLongitudinalSnapshot(base, asOf).dashboard.functionalTrends.dailyFunctioning, {
    baseline: 8, latest: null, change: null, trend: 'insufficient-data',
    firstPeriod: '2026-12-01', latestPeriod: null, populatedPeriods: 1,
  });
  assert.equal(buildLongitudinalSnapshot(base, asOf).dashboard.functionalTrends.sleepQuality.populatedPeriods, 0);
});

test('AI context cites real IDs, retains verified trends, caps excerpts and excludes free text', () => {
  const data = {
    observations: Array.from({ length: 14 }, (_, index) => ({
      ...observation, id: `ai-${index}`, note: 'fictional-private-note', symptom: 'x'.repeat(140),
    })),
    checkIns: [
      { id: 'check-ai', observationId: 'ai-0', recordedAt: '2026-12-04', discomfort: 1 },
      { id: 'check-ai-follow', observationId: 'ai-0', recordedAt: '2026-12-05', dailyFunctioning: 9 },
    ],
  };
  const snapshot = buildLongitudinalSnapshot(data, asOf, { consultation: { questions: ['fictional-private-question'] } });
  const ai = buildAIContext(snapshot);
  assert.equal(ai.observationsAndCheckIns.length, 12);
  assert.equal(ai.limitations.omittedEvents, 4);
  assert.equal(ai.limitations.observationsWithoutCheckIns, 13);
  assert.equal(ai.recurring[0].observationCount, 14);
  assert.equal(ai.recurring[0].symptom.length, 101);
  assert.equal(ai.recurring[0].firstObservationId, 'ai-0');
  assert.equal(ai.recurring[0].recentObservationIds.length, 6);
  assert.deepEqual(ai.observationsAndCheckIns.at(-1).ref, { source: 'check-in', id: 'check-ai-follow', observationId: 'ai-0' });
  assert.equal(ai.followUps[0].discomfort.change, -3);
  assert.equal(ai.followUps[0].discomfortResponseId, 'check-ai');
  assert.equal(ai.followUps[0].dailyFunctioningResponseId, 'check-ai-follow');
  assert.equal(ai.functionalHealth.periods[0].sources.length, 6);
  assert.equal(ai.functionalHealth.periods[0].sourceCount, 15);
  assert.equal(JSON.stringify(ai).includes('fictional-private'), false);
  assert.equal(JSON.stringify(ai).includes('recommendation'), false);
  const c = demoProfiles[2];
  const functional = buildAIContext(buildLongitudinalSnapshot(c.input, c.asOf, c.options));
  assert.equal(functional.functionalHealth.periods.length, 3);
  assert.equal(functional.limitations.omittedScoredPeriods, 3);
  assert.deepEqual(functional.functionalHealth.earlierEndpointReferences, [{
    periodStart: '2026-07-01', sources: [{ source: 'wellness', id: 'c-wellness-1' }], sourceCount: 1,
  }]);
  assert.deepEqual(functional.functionalHealth.periods.at(-1).sources, [{ source: 'wellness', id: 'c-wellness-6' }]);
  const empty = buildAIContext(buildLongitudinalSnapshot({ observations: [] }, asOf));
  assert.deepEqual(empty.observationsAndCheckIns, []);
  assert.deepEqual(empty.functionalHealth.periods, []);
  assert.equal(empty.functionalHealth.trends.mobility.trend, 'insufficient-data');
});

test('AI context limits recurring concerns and follow-ups to the six most recently recorded', () => {
  const regions = ['Head', 'Neck', 'Shoulders', 'Elbows', 'Chest', 'Abdomen', 'Hips', 'Knees'];
  const observations = regions.flatMap((bodyRegion, index) => [
    { ...observation, id: `original-${index}`, bodyRegion, observedAt: '2026-11-30' },
    { ...observation, id: `recurred-${index}`, bodyRegion, observedAt: `2026-12-0${index + 1}` },
  ]);
  const checkIns = regions.map((_, index) => ({
    id: `response-${index}`, observationId: `original-${index}`, recordedAt: `2026-12-0${index + 2}`, discomfort: 0,
  }));
  const ai = buildAIContext(buildLongitudinalSnapshot({ observations, checkIns }, asOf));
  assert.deepEqual(ai.recurring.map(({ bodyRegion }) => bodyRegion), regions.slice(2).reverse());
  assert.deepEqual(ai.followUps.map(({ discomfortResponseId }) => discomfortResponseId),
    ['response-7', 'response-6', 'response-5', 'response-4', 'response-3', 'response-2']);
  assert.equal(ai.limitations.omittedFollowUps, 2);
  assert.equal(ai.limitations.omittedRecurringConcerns, 2);
});
