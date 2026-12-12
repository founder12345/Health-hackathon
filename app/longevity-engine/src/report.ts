import { summarizePatterns, toProgression } from './history.js';
import { asOfTime, buildTimelines, iso, text } from './records.js';
import type { ConsultationOptions, ConsultationReport, HistoryInput, RecordedDate } from './types.js';

export function generateConsultationReport(
  input: HistoryInput, asOf: RecordedDate, options: ConsultationOptions = {},
): ConsultationReport {
  const cutoff = asOfTime(asOf);
  const timelines = buildTimelines(input, cutoff);
  const labels = options.bodyRegions ?? timelines.map((timeline) => timeline.bodyRegion);
  const selected = new Map<string, string>();
  for (const label of labels.map(text).filter(Boolean)) {
    const key = label.toLowerCase();
    if (!selected.has(key)) selected.set(key, label);
  }
  const questions = [...new Set((options.questions ?? []).map(text).filter(Boolean))];
  const byRegion = new Map<string, typeof timelines>();
  for (const timeline of timelines) {
    const key = timeline.bodyRegion.toLowerCase();
    const group = byRegion.get(key) ?? [];
    group.push(timeline);
    byRegion.set(key, group);
  }

  return {
    source: 'patient-reported',
    asOf: iso(cutoff),
    selectedBodyRegions: [...selected.values()],
    regions: [...selected].map(([key, bodyRegion]) => {
      const region = byRegion.get(key) ?? [];
      return { bodyRegion, patterns: summarizePatterns(region, cutoff), observations: region.map(toProgression) };
    }),
    questionsForHealthcareProfessional: questions,
  };
}
