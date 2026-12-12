import type { AnalyticsInput, RecordedDate, SnapshotOptions } from './types.js';

export interface DemoProfile {
  id: 'A' | 'B' | 'C';
  name: string;
  age: number;
  fictional: true;
  asOf: RecordedDate;
  input: AnalyticsInput;
  options: SnapshotOptions;
}

/** All profile details and records in this module are fictional. */
export const demoProfiles: readonly DemoProfile[] = [
  {
    id: 'A',
    name: 'Alex',
    age: 45,
    fictional: true,
    asOf: '2026-12-12T18:00:00Z',
    input: {
      observations: [
        { id: 'a-back-1', bodyRegion: 'Lower back', symptom: 'Discomfort', observedAt: '2026-10-30', discomfort: 4, dailyFunctioning: 8, reportedFrequency: 'Occasional' },
        { id: 'a-back-2', bodyRegion: 'Lower back', symptom: 'Discomfort', observedAt: '2026-11-09', discomfort: 5, dailyFunctioning: 7 },
        { id: 'a-back-3', bodyRegion: 'Lower back', symptom: 'Discomfort', observedAt: '2026-11-22', discomfort: 6, dailyFunctioning: 6, note: 'Getting up from a desk felt more difficult this week.' },
        { id: 'a-back-4', bodyRegion: 'Lower back', symptom: 'Discomfort', observedAt: '2026-12-07', discomfort: 7, dailyFunctioning: 5 },
      ],
      checkIns: [
        { id: 'a-check-1', observationId: 'a-back-1', recordedAt: '2026-11-03', discomfort: 2, dailyFunctioning: 9, reportedTrend: 'improving' },
        { id: 'a-check-4', observationId: 'a-back-4', recordedAt: '2026-12-10', discomfort: 8, dailyFunctioning: 4, reportedTrend: 'worsening' },
      ],
    },
    options: {
      granularity: 'weekly',
      consultation: {
        bodyRegions: ['Lower back'],
        questions: ['Which details about these episodes would be helpful to record?'],
      },
    },
  },
  {
    id: 'B',
    name: 'Sam',
    age: 39,
    fictional: true,
    asOf: '2026-12-12T18:00:00Z',
    input: {
      observations: [
        { id: 'b-shoulder', bodyRegion: 'Shoulders', symptom: 'Stiffness', observedAt: '2026-11-17', discomfort: 6, dailyFunctioning: 5 },
        { id: 'b-knee', bodyRegion: 'Knees', symptom: 'Discomfort', observedAt: '2026-11-23', discomfort: 5, dailyFunctioning: 6 },
      ],
      checkIns: [
        { id: 'b-shoulder-1', observationId: 'b-shoulder', recordedAt: '2026-11-20', discomfort: 3, dailyFunctioning: 7, reportedTrend: 'improving' },
        { id: 'b-knee-1', observationId: 'b-knee', recordedAt: '2026-11-27', discomfort: 2, dailyFunctioning: 8, reportedTrend: 'improving' },
        { id: 'b-shoulder-2', observationId: 'b-shoulder', recordedAt: '2026-12-01', discomfort: 0, dailyFunctioning: 9, status: 'resolved' },
        { id: 'b-knee-2', observationId: 'b-knee', recordedAt: '2026-12-04', discomfort: 0, dailyFunctioning: 9, status: 'resolved' },
      ],
      reminders: [
        { id: 'b-reminder-1', observationId: 'b-shoulder', scheduledFor: '2026-11-20', status: 'completed', completedAt: '2026-11-20' },
        { id: 'b-reminder-2', observationId: 'b-knee', scheduledFor: '2026-12-03', status: 'completed', completedAt: '2026-12-04' },
        { id: 'b-reminder-3', observationId: 'b-knee', scheduledFor: '2026-12-10', status: 'cancelled', cancelledAt: '2026-12-06' },
      ],
    },
    options: { granularity: 'weekly' },
  },
  {
    id: 'C',
    name: 'Jordan',
    age: 52,
    fictional: true,
    asOf: '2026-12-12T18:00:00Z',
    input: {
      observations: [],
      wellness: [
        { id: 'c-wellness-1', recordedAt: '2026-07-12', mobility: 5, sleepQuality: 6, energy: 5, dailyFunctioning: 6, physicalComfort: 6 },
        { id: 'c-wellness-2', recordedAt: '2026-08-16', mobility: 6, sleepQuality: 6, energy: 5, dailyFunctioning: 7, physicalComfort: 6 },
        { id: 'c-wellness-3', recordedAt: '2026-09-11', mobility: 5, sleepQuality: 5, energy: 4, dailyFunctioning: 5 },
        { id: 'c-wellness-4', recordedAt: '2026-10-09', mobility: 7, sleepQuality: 6, energy: 6, dailyFunctioning: 7, physicalComfort: 7 },
        { id: 'c-wellness-5', recordedAt: '2026-11-08', mobility: 8, sleepQuality: 7, energy: 7, dailyFunctioning: 8 },
        { id: 'c-wellness-6', recordedAt: '2026-12-05', mobility: 7, sleepQuality: 8, energy: 7, dailyFunctioning: 8, physicalComfort: 8 },
      ],
      preventiveEngagements: [
        { id: 'c-preventive-1', recordedAt: '2026-08-20' },
        { id: 'c-preventive-2', recordedAt: '2026-11-17' },
      ],
    },
    options: { granularity: 'monthly' },
  },
];
