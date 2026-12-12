import { summarizePatterns, toProgression } from './history.ts';
import { asOfTime, assertObject, buildTimelines, chronologicalTimeline, iso, records, text } from './records.ts';
import type { ConsultationOptions, ConsultationReport, HistoricalPattern, HistoryInput, ObservationProgression, RecordedDate, TimelineEvent } from './types.ts';

export function buildReport(
  patterns: readonly HistoricalPattern[],
  progressions: readonly ObservationProgression[],
  timeline: readonly TimelineEvent[],
  cutoff: number,
  options: ConsultationOptions,
): ConsultationReport {
  assertObject(options, 'consultation options');
  const labels = records(options.bodyRegions ?? progressions.map((row) => row.bodyRegion), 'bodyRegions');
  const selected = new Map<string, string>();
  for (const label of labels.map(text).filter(Boolean)) {
    const key = label.toLowerCase();
    if (!selected.has(key)) selected.set(key, label);
  }
  const questions = [...new Set(records(options.questions ?? [], 'questions').map(text).filter(Boolean))];
  const byRegion = new Map<string, { patterns: HistoricalPattern[]; observations: ObservationProgression[] }>();
  for (const key of selected.keys()) byRegion.set(key, { patterns: [], observations: [] });
  for (const pattern of patterns) byRegion.get(pattern.bodyRegion.toLowerCase())?.patterns.push(pattern);
  for (const observation of progressions) byRegion.get(observation.bodyRegion.toLowerCase())?.observations.push(observation);

  return {
    source: 'patient-reported',
    asOf: iso(cutoff),
    selectedBodyRegions: [...selected.values()],
    regions: [...selected].map(([key, bodyRegion]) => {
      const region = byRegion.get(key);
      return {
        bodyRegion,
        patterns: region?.patterns ?? [],
        observations: region?.observations ?? [],
      };
    }),
    timeline: timeline.filter((event) => selected.has(event.bodyRegion.toLowerCase())),
    questionsForHealthcareProfessional: questions,
  };
}

export function generateConsultationReport(
  input: HistoryInput, asOf: RecordedDate, options: ConsultationOptions = {},
): ConsultationReport {
  const cutoff = asOfTime(asOf);
  const timelines = buildTimelines(input, cutoff);
  const progressions = timelines.map(toProgression);
  return buildReport(summarizePatterns(timelines, cutoff), progressions, chronologicalTimeline(progressions), cutoff, options);
}
