import { asOfTime, buildTimelines, type Timeline } from './records.js';
import type { HistoricalPattern, HistoryInput, ObservationProgression, ProgressionEntry, RecordedDate, ScoreComparison } from './types.js';

export function compareScores(baseline: number | null, latest: number | null, higherIsBetter: boolean): ScoreComparison {
  if (baseline === null || latest === null) {
    return { baseline, latest, change: null, trend: 'insufficient-data' };
  }
  const change = latest - baseline;
  const trend = change === 0 ? 'unchanged'
    : (higherIsBetter ? change > 0 : change < 0) ? 'improving' : 'worsening';
  return { baseline, latest, change, trend };
}

type Metric = 'discomfort' | 'dailyFunctioning';
interface Endpoint {
  time: number;
  value: number | null;
}

function endpoints(histories: readonly (readonly ProgressionEntry[])[], metric: Metric) {
  let first: Endpoint | undefined;
  let latest: Endpoint | undefined;
  for (const history of histories) {
    for (const row of history) {
      const value = row[metric];
      if (value === null) continue;
      const time = Date.parse(row.recordedAt);
      if (!first || time < first.time) first = { time, value };
      else if (time === first.time && first.value !== value) first.value = null;
      if (!latest || time > latest.time) latest = { time, value };
      else if (time === latest.time && latest.value !== value) latest.value = null;
    }
  }
  return { first, latest };
}

function latestResponseScore(history: Timeline['history'], metric: Metric): number | null {
  let latestTime: string | undefined;
  let latestValue: number | null = null;
  for (let index = history.length - 1; index > 0; index--) {
    const row = history[index]!;
    if (row.recordedAt === history[0].recordedAt || (latestTime && row.recordedAt !== latestTime)) break;
    const value = row[metric];
    if (value === null) continue;
    if (latestTime && latestValue !== value) return null;
    latestTime = row.recordedAt;
    latestValue = value;
  }
  return latestValue;
}

export function toProgression(timeline: Timeline): ObservationProgression {
  const original = timeline.history[0];
  return {
    ...timeline,
    discomfort: compareScores(original.discomfort, latestResponseScore(timeline.history, 'discomfort'), false),
    dailyFunctioning: compareScores(original.dailyFunctioning, latestResponseScore(timeline.history, 'dailyFunctioning'), true),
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
    const firstObservedAt = first.history[0].recordedAt;
    const latestObservedAt = group.at(-1)!.history[0].recordedAt;
    const histories = group.map((timeline) => timeline.history);
    function compareHistory(metric: Metric) {
      const { first, latest } = endpoints(histories, metric);
      return compareScores(first?.value ?? null, first?.time !== latest?.time ? latest?.value ?? null : null, metric === 'dailyFunctioning');
    }
    return {
      bodyRegion: first.bodyRegion,
      symptom: first.symptom,
      observationCount: group.length,
      isRecurring: group.length > 1,
      firstObservedAt,
      latestObservedAt,
      daysSinceFirstObservation: Math.floor((cutoff - Date.parse(firstObservedAt)) / 86_400_000),
      observationIds: group.map((row) => row.observationId),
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
