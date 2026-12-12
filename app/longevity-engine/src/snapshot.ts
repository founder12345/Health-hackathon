import { buildAnalytics, summarizeFunctionalTrends } from './analytics.ts';
import { groupReminders, summarizeCompletion } from './follow-ups.ts';
import { summarizePatterns, toProgression } from './history.ts';
import { asOfTime, assertObject, buildTimelines, chronologicalTimeline, iso } from './records.ts';
import { buildReport } from './report.ts';
import type { AnalyticsInput, BodyMapIndicator, LongitudinalSnapshot, ObservationProgression, RecordedDate, ReportedTrend, SnapshotOptions, TimelineEvent, WellnessReference } from './types.ts';

function getBodyMap(progressions: readonly ObservationProgression[], events: readonly TimelineEvent[]): BodyMapIndicator[] {
  const regions = new Map<string, { indicator: BodyMapIndicator; trends: Set<ReportedTrend> }>();
  for (const row of progressions) {
    const key = row.bodyRegion.toLowerCase();
    let region = regions.get(key);
    if (!region) {
      region = {
        indicator: {
          bodyRegion: row.bodyRegion, recordedCount: 0, resolvedCount: 0, unresolvedCount: 0,
          observationsWithStatusConflicts: 0, latestRecordedAt: row.history[0]!.recordedAt, reportedTrend: null,
        },
        trends: new Set(),
      };
      regions.set(key, region);
    }
    region.indicator.recordedCount++;
    if (row.statusConflictsAt.length) region.indicator.observationsWithStatusConflicts++;
    if (row.status === 'resolved') region.indicator.resolvedCount++;
    else region.indicator.unresolvedCount++;
  }
  for (const row of events) {
    const { indicator, trends } = regions.get(row.bodyRegion.toLowerCase())!;
    if (indicator.latestRecordedAt !== row.recordedAt) {
      indicator.latestRecordedAt = row.recordedAt;
      trends.clear();
    }
    if (row.reportedTrend) trends.add(row.reportedTrend);
  }
  return [...regions.values()].map(({ indicator, trends }) => ({
    ...indicator, reportedTrend: trends.size === 1 ? [...trends][0]! : null,
  }));
}

export function buildLongitudinalSnapshot(
  input: AnalyticsInput, asOf: RecordedDate, options: SnapshotOptions = {},
): LongitudinalSnapshot {
  assertObject(options, 'snapshot options');
  const cutoff = asOfTime(asOf);
  const granularity = options.granularity ?? 'monthly';
  const timelines = buildTimelines(input, cutoff);
  const followUps = timelines.map(toProgression);
  const timeline = chronologicalTimeline(followUps);
  const patterns = summarizePatterns(timelines, cutoff);
  const reminders = groupReminders(input.reminders ?? [], cutoff, timelines);
  const wellnessSources = new Map<string, WellnessReference[]>();
  const periods = buildAnalytics(input, granularity, cutoff, timelines, reminders, wellnessSources);

  return {
    source: 'patient-reported',
    asOf: iso(cutoff),
    dashboard: {
      granularity,
      periods,
      functionalTrends: summarizeFunctionalTrends(periods),
      followUpCompletion: summarizeCompletion(reminders),
    },
    bodyMap: getBodyMap(followUps, timeline),
    timeline,
    recurring: patterns.filter((pattern) => pattern.isRecurring),
    followUps,
    reminders,
    consultationReport: buildReport(patterns, followUps, timeline, cutoff, options.consultation ?? {}),
    wellnessSources: Object.fromEntries(wellnessSources),
  };
}
