import { asOfTime, buildTimelines, type Timeline } from './records.js';
import type { HistoricalPattern, HistoryInput, ObservationProgression, ProgressionEntry, RecordedDate, ScoreComparison } from './types.js';

function compare(baseline: number | null, latest: number | null, higherIsBetter: boolean): ScoreComparison {
  if (baseline === null || latest === null) {
    return { baseline, latest, change: null, trend: 'insufficient-data' };
  }
  const change = latest - baseline;
  const trend = change === 0 ? 'unchanged'
    : (higherIsBetter ? change > 0 : change < 0) ? 'improving' : 'worsening';
  return { baseline, latest, change, trend };
}

export function toProgression(timeline: Timeline): ObservationProgression {
  const [original, ...checkIns] = timeline.history;
  const compareWithOriginal = (metric: 'discomfort' | 'dailyFunctioning') =>
    compare(original![metric], checkIns.findLast((entry) => entry[metric] !== null)?.[metric] ?? null, metric === 'dailyFunctioning');
  return {
    ...timeline,
    discomfort: compareWithOriginal('discomfort'),
    dailyFunctioning: compareWithOriginal('dailyFunctioning'),
  };
}

export function compareFollowUps(input: HistoryInput, asOf: RecordedDate): ObservationProgression[] {
  return buildTimelines(input, asOfTime(asOf)).map(toProgression);
}

export function summarizePatterns(timelines: readonly Timeline[], cutoff: number): HistoricalPattern[] {
  const groups = new Map<string, Timeline[]>();
  for (const timeline of timelines) {
    const key = JSON.stringify([timeline.bodyRegion.toLowerCase(), timeline.symptom.toLowerCase()]);
    const group = groups.get(key);
    if (group) group.push(timeline);
    else groups.set(key, [timeline]);
  }
  return [...groups.values()].map((group) => {
    const first = group[0]!;
    const firstObservedAt = first.history[0]!.recordedAt;
    const latestObservedAt = group.at(-1)!.history[0]!.recordedAt;
    const history = group.flatMap((timeline) => timeline.history)
      .sort((a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt));
    function compareHistory(metric: keyof Pick<ProgressionEntry, 'discomfort' | 'dailyFunctioning'>) {
      const scored = history.filter((entry) => entry[metric] !== null);
      return compare(scored[0]?.[metric] ?? null, scored.length > 1 ? scored.at(-1)![metric] : null, metric === 'dailyFunctioning');
    }
    return {
      bodyRegion: first.bodyRegion,
      symptom: first.symptom,
      observationCount: group.length,
      isRecurring: group.length > 1,
      firstObservedAt,
      latestObservedAt,
      daysSinceFirstObservation: Math.floor((cutoff - Date.parse(firstObservedAt)) / 86_400_000),
      unresolvedObservationIds: group.filter((row) => row.status === 'unresolved').map((row) => row.observationId),
      discomfort: compareHistory('discomfort'),
      dailyFunctioning: compareHistory('dailyFunctioning'),
    };
  });
}

export function recognizePatterns(input: HistoryInput, asOf: RecordedDate): HistoricalPattern[] {
  const cutoff = asOfTime(asOf);
  return summarizePatterns(buildTimelines(input, cutoff), cutoff);
}
