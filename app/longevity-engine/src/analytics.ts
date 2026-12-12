import { groupReminders, summarizeCompletion } from './follow-ups.js';
import { compareScores } from './history.js';
import { asOfTime, buildTimelines, datedRows, records, score, type Timeline } from './records.js';
import type { AnalyticsInput, AnalyticsPoint, FunctionalTrend, Granularity, MetricAverage, OrganizedReminders, RecordedDate, WellnessMetric, WellnessReference } from './types.js';

const metrics: readonly WellnessMetric[] = ['mobility', 'energy', 'sleepQuality', 'physicalComfort', 'dailyFunctioning'];

function periodStart(time: number, granularity: Granularity): string {
  const date = new Date(time);
  if (granularity === 'weekly') date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  if (granularity === 'monthly') date.setUTCDate(1);
  if (granularity === 'yearly') date.setUTCMonth(0, 1);
  return date.toISOString().split('T')[0]!;
}

interface Bucket {
  observations: number;
  checkIns: number;
  preventiveEngagements: number;
  wellness: Map<WellnessMetric, { total: number; count: number }>;
  reminders: OrganizedReminders;
}

function addWellnessScore(bucket: Bucket, metric: WellnessMetric, value: number | null): void {
  if (value === null) return;
  const previous = bucket.wellness.get(metric) ?? { total: 0, count: 0 };
  bucket.wellness.set(metric, { total: previous.total + value, count: previous.count + 1 });
}

export function buildAnalytics(
  input: AnalyticsInput, granularity: Granularity, cutoff: number, timelines: readonly Timeline[],
  reminders: OrganizedReminders, wellnessSources?: Map<string, WellnessReference[]>,
): AnalyticsPoint[] {
  if (granularity !== 'weekly' && granularity !== 'monthly' && granularity !== 'yearly') {
    throw new RangeError('granularity must be weekly, monthly, or yearly');
  }
  const buckets = new Map<string, Bucket>();
  function getBucket(key: string) {
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        observations: 0, checkIns: 0, preventiveEngagements: 0,
        wellness: new Map(),
        reminders: { upcoming: [], due: [], completed: [], cancelled: [] },
      };
      buckets.set(key, bucket);
    }
    return bucket;
  }
  function recordSource(key: string, reference: WellnessReference) {
    if (!wellnessSources) return;
    const sources = wellnessSources.get(key) ?? [];
    sources.push(reference);
    wellnessSources.set(key, sources);
  }

  for (const { observationId, history } of timelines) {
    for (const record of history) {
      const key = periodStart(Date.parse(record.recordedAt), granularity);
      const bucket = getBucket(key);
      if (record.source === 'observation') bucket.observations++;
      else bucket.checkIns++;
      addWellnessScore(bucket, 'dailyFunctioning', record.dailyFunctioning);
      if (record.dailyFunctioning !== null) {
        recordSource(key, record.source === 'check-in'
          ? { source: 'check-in', id: record.id, observationId }
          : { source: 'observation', id: record.id });
      }
    }
  }

  for (const { row, time } of datedRows(records(input.wellness ?? [], 'wellness'), (record) => record.recordedAt, cutoff)) {
    const key = periodStart(time, granularity);
    const bucket = getBucket(key);
    let contributed = false;
    for (const metric of metrics) {
      const value = score(row[metric]);
      addWellnessScore(bucket, metric, value);
      contributed ||= value !== null;
    }
    if (contributed) recordSource(key, { source: 'wellness', id: row.id });
  }
  for (const { time } of datedRows(records(input.preventiveEngagements ?? [], 'preventiveEngagements'), (record) => record.recordedAt, cutoff)) {
    getBucket(periodStart(time, granularity)).preventiveEngagements++;
  }

  for (const group of ['due', 'completed', 'cancelled'] as const) {
    for (const reminder of reminders[group]) {
      const time = Date.parse(reminder.scheduledFor);
      if (time <= cutoff) getBucket(periodStart(time, granularity)).reminders[group].push(reminder);
    }
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => Date.parse(a) - Date.parse(b))
    .map(([start, bucket]) => {
      const wellness = Object.fromEntries(metrics.map((metric): [WellnessMetric, MetricAverage] => {
        const sample = bucket.wellness.get(metric);
        return [metric, { average: sample ? sample.total / sample.count : null, sampleCount: sample?.count ?? 0 }];
      })) as AnalyticsPoint['wellness'];
      const { completedCount, dueCount, cancelledCount, completionRate } = summarizeCompletion(bucket.reminders);
      return {
        periodStart: start,
        wellness,
        observationCount: bucket.observations,
        checkInCount: bucket.checkIns,
        preventiveEngagementCount: bucket.preventiveEngagements,
        followUps: { completedCount, dueCount, cancelledCount, completionRate },
      };
    });
}

export function summarizeFunctionalTrends(periods: readonly AnalyticsPoint[]): Record<WellnessMetric, FunctionalTrend> {
  const trends = metrics.map((metric): [WellnessMetric, FunctionalTrend] => {
    const populated = periods.filter((period) => period.wellness[metric].average !== null);
    const first = populated[0];
    const latest = populated.length > 1 ? populated.at(-1) : undefined;
    return [metric, {
      ...compareScores(first?.wellness[metric].average ?? null, latest?.wellness[metric].average ?? null, true),
      firstPeriod: first?.periodStart ?? null,
      latestPeriod: latest?.periodStart ?? null,
      populatedPeriods: populated.length,
    }];
  });
  return Object.fromEntries(trends) as Record<WellnessMetric, FunctionalTrend>;
}

export function aggregateLongevity(
  input: AnalyticsInput, granularity: Granularity, asOf: RecordedDate,
): AnalyticsPoint[] {
  const cutoff = asOfTime(asOf);
  const timelines = buildTimelines(input, cutoff);
  const reminders = groupReminders(input.reminders ?? [], cutoff, timelines);
  return buildAnalytics(input, granularity, cutoff, timelines, reminders);
}
