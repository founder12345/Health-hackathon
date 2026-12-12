import type { LongitudinalSnapshot, TimelineEvent } from './types.js';

const limits = { events: 12, recurring: 6, followUps: 6, periods: 3, references: 6 };
const shortLabel = (label: string) => label.length > 100 ? label.slice(0, 100) + '…' : label;

function reference(event: TimelineEvent) {
  return { source: event.source, id: event.id, observationId: event.observationId };
}

export function buildAIContext(snapshot: LongitudinalSnapshot) {
  const recentEvents = snapshot.timeline.slice(-limits.events);
  const recurring = [...snapshot.recurring]
    .sort((a, b) => Date.parse(b.latestObservedAt) - Date.parse(a.latestObservedAt));
  const checkedIn = snapshot.followUps.filter((row) => row.history.length > 1)
    .sort((a, b) => Date.parse(b.history.at(-1)!.recordedAt) - Date.parse(a.history.at(-1)!.recordedAt));
  const scoredPeriods = snapshot.dashboard.periods.filter((row) => snapshot.wellnessSources[row.periodStart]?.length);
  const recentPeriods = scoredPeriods.slice(-limits.periods);
  const recentPeriodStarts = new Set(recentPeriods.map((row) => row.periodStart));
  const otherEndpoints = new Set<string>();
  for (const { firstPeriod, latestPeriod } of Object.values(snapshot.dashboard.functionalTrends)) {
    for (const endpoint of [firstPeriod, latestPeriod]) {
      if (endpoint && !recentPeriodStarts.has(endpoint)) otherEndpoints.add(endpoint);
    }
  }
  function periodReferences(periodStart: string) {
    const sources = snapshot.wellnessSources[periodStart] ?? [];
    return { sources: sources.slice(0, limits.references), sourceCount: sources.length };
  }
  const followUps = checkedIn.slice(0, limits.followUps).map((row) => ({
    observationId: row.observationId,
    originalRecordedAt: row.history[0]!.recordedAt,
    latestResponseAt: row.history.at(-1)!.recordedAt,
    responseCount: row.history.length - 1,
    status: row.status,
    statusConflictCount: row.statusConflictsAt.length,
    discomfort: row.discomfort,
    dailyFunctioning: row.dailyFunctioning,
    discomfortResponseId: row.discomfort.latest === null ? null : row.history.findLast((event) =>
      event.source === 'check-in' && event.discomfort !== null)?.id ?? null,
    dailyFunctioningResponseId: row.dailyFunctioning.latest === null ? null : row.history.findLast((event) =>
      event.source === 'check-in' && event.dailyFunctioning !== null)?.id ?? null,
  }));

  return {
    source: snapshot.source,
    asOf: snapshot.asOf,
    observationsAndCheckIns: recentEvents.map((event) => ({
      ref: reference(event),
      recordedAt: event.recordedAt,
      bodyRegion: shortLabel(event.bodyRegion),
      symptom: shortLabel(event.symptom),
      discomfort: event.discomfort,
      dailyFunctioning: event.dailyFunctioning,
      reportedStatus: event.reportedStatus,
      reportedTrend: event.reportedTrend,
    })),
    recurring: recurring.slice(0, limits.recurring).map((row) => ({
      bodyRegion: shortLabel(row.bodyRegion),
      symptom: shortLabel(row.symptom),
      observationCount: row.observationCount,
      unresolvedCount: row.unresolvedObservationIds.length,
      firstObservedAt: row.firstObservedAt,
      latestObservedAt: row.latestObservedAt,
      discomfort: row.discomfort,
      dailyFunctioning: row.dailyFunctioning,
      firstObservationId: row.observationIds[0],
      recentObservationIds: row.observationIds.slice(-limits.references),
    })),
    followUps,
    functionalHealth: {
      granularity: snapshot.dashboard.granularity,
      periods: recentPeriods.map(({ periodStart, wellness }) => ({
        periodStart, wellness, ...periodReferences(periodStart),
      })),
      earlierEndpointReferences: [...otherEndpoints].map((periodStart) => ({
        periodStart, ...periodReferences(periodStart),
      })),
      trends: snapshot.dashboard.functionalTrends,
    },
    limitations: {
      omittedEvents: snapshot.timeline.length - recentEvents.length,
      omittedRecurringConcerns: Math.max(0, recurring.length - limits.recurring),
      omittedFollowUps: checkedIn.length - followUps.length,
      omittedScoredPeriods: Math.max(0, scoredPeriods.length - limits.periods),
      observationsWithoutCheckIns: snapshot.followUps.length - checkedIn.length,
      observationsWithStatusConflicts: snapshot.followUps.filter((row) => row.statusConflictsAt.length > 0).length,
    },
  };
}

export type AIContext = ReturnType<typeof buildAIContext>;
