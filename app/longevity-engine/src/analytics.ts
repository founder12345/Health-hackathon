import { groupReminders, summarizeCompletion } from './follow-ups.js';
import { asOfTime, buildTimelines, datedRows, score, timestamp } from './records.js';
import type { AnalyticsInput, AnalyticsPoint, Granularity, MetricAverage, OrganizedReminders, RecordedDate, WellnessMetric } from './types.js';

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

export function aggregateLongevity(
  input: AnalyticsInput, granularity: Granularity, asOf: RecordedDate,
): AnalyticsPoint[] {
  const cutoff = asOfTime(asOf);
  const buckets = new Map<string, Bucket>();
  function getBucket(time: number): Bucket {
    const key = periodStart(time, granularity);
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

  const timelines = buildTimelines(input, cutoff);
  const observationTimes = new Map(timelines.map(({ observationId, history }) => [observationId, Date.parse(history[0]!.recordedAt)]));
  for (const { history } of timelines) {
    for (const record of history) {
      const bucket = getBucket(Date.parse(record.recordedAt));
      if (record.source === 'observation') bucket.observations++;
      else bucket.checkIns++;
      addWellnessScore(bucket, 'dailyFunctioning', record.dailyFunctioning);
    }
  }

  for (const { row, time } of datedRows(input.wellness ?? [], (record) => record.recordedAt, cutoff)) {
    const bucket = getBucket(time);
    for (const metric of metrics) addWellnessScore(bucket, metric, score(row[metric]));
  }
  for (const { time } of datedRows(input.preventiveEngagements ?? [], (record) => record.recordedAt, cutoff)) {
    getBucket(time).preventiveEngagements++;
  }

  const reminders = groupReminders((input.reminders ?? []).filter((row) => {
    const observationTime = observationTimes.get(row?.observationId);
    const scheduledTime = timestamp(row?.scheduledFor);
    return observationTime !== undefined && scheduledTime !== null && scheduledTime >= observationTime;
  }), cutoff);
  for (const group of ['due', 'completed', 'cancelled'] as const) {
    for (const reminder of reminders[group]) {
      const time = Date.parse(reminder.scheduledFor);
      if (time <= cutoff) getBucket(time).reminders[group].push(reminder);
    }
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => Date.parse(a) - Date.parse(b))
    .map(([start, bucket]) => {
      const wellness = Object.fromEntries(metrics.map((metric): [WellnessMetric, MetricAverage] => {
        const sample = bucket.wellness.get(metric);
        return [metric, { average: sample ? sample.total / sample.count : null, sampleCount: sample?.count ?? 0 }];
      })) as Record<WellnessMetric, MetricAverage>;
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
