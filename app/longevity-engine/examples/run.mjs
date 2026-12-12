import { readFileSync } from 'node:fs';
import {
  aggregateLongevity, calculateFollowUpCompletion, compareFollowUps,
  generateConsultationReport, organizeFollowUps, recognizePatterns,
} from '../dist/index.js';

const { persona, asOf, input, reportOptions } = JSON.parse(readFileSync(new URL('./input.json', import.meta.url), 'utf8'));
const [firstPattern] = recognizePatterns(input, asOf);
const [, ongoingObservation] = compareFollowUps(input, asOf);
const reminders = organizeFollowUps(input.reminders, asOf);
const [, december] = aggregateLongevity(input, 'monthly', asOf);
const { source, selectedBodyRegions, questionsForHealthcareProfessional } =
  generateConsultationReport(input, asOf, reportOptions);
const output = {
  persona,
  asOf,
  firstPattern,
  ongoingObservation,
  nextReminder: reminders.upcoming[0],
  completion: calculateFollowUpCompletion(input.reminders, asOf),
  december,
  consultationReportHeader: { source, selectedBodyRegions, questionsForHealthcareProfessional },
};
process.stdout.write(JSON.stringify(output, null, 2) + '\n');
