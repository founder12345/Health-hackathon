/** Dates accept YYYY-MM-DD or an RFC 3339 timestamp with an explicit offset. */
export type RecordedDate = string;
export type ObservationStatus = 'resolved' | 'unresolved';
export type ReportedTrend = 'improving' | 'unchanged' | 'worsening';
export type Trend = ReportedTrend | 'insufficient-data';

interface ReportedDetails {
  discomfort?: number | null;
  dailyFunctioning?: number | null;
  status?: ObservationStatus | null;
  reportedTrend?: ReportedTrend | null;
  note?: string | null;
}

export interface Observation extends ReportedDetails {
  id: string;
  bodyRegion: string;
  symptom: string;
  observedAt: RecordedDate;
  reportedOnsetAt?: RecordedDate | null;
  reportedFrequency?: string | null;
  recordedStatus?: { status: ObservationStatus; recordedAt: RecordedDate } | null;
}

export interface CheckIn extends ReportedDetails {
  id: string;
  observationId: string;
  recordedAt: RecordedDate;
}

export interface FollowUpReminder {
  id: string;
  observationId: string;
  scheduledFor: RecordedDate;
  status: 'pending' | 'completed' | 'cancelled';
  completedAt?: RecordedDate | null;
  cancelledAt?: RecordedDate | null;
}

export interface WellnessEntry {
  id: string;
  recordedAt: RecordedDate;
  mobility?: number | null;
  energy?: number | null;
  sleepQuality?: number | null;
  physicalComfort?: number | null;
  dailyFunctioning?: number | null;
}

export interface PreventiveEngagement {
  id: string;
  recordedAt: RecordedDate;
}

export interface HistoryInput {
  observations: readonly Observation[];
  checkIns?: readonly CheckIn[] | null;
}

export interface AnalyticsInput extends HistoryInput {
  reminders?: readonly FollowUpReminder[] | null;
  wellness?: readonly WellnessEntry[] | null;
  preventiveEngagements?: readonly PreventiveEngagement[] | null;
}

export interface ProgressionEntry {
  source: 'observation' | 'check-in';
  id: string;
  recordedAt: string;
  discomfort: number | null;
  dailyFunctioning: number | null;
  reportedStatus: ObservationStatus | null;
  reportedTrend: ReportedTrend | null;
  note: string | null;
}

export interface ScoreComparison {
  baseline: number | null;
  latest: number | null;
  change: number | null;
  trend: Trend;
}

export interface ObservationProgression {
  observationId: string;
  bodyRegion: string;
  symptom: string;
  status: ObservationStatus;
  reportedOnsetAt: string | null;
  reportedFrequency: string | null;
  history: ProgressionEntry[];
  statusConflictsAt: string[];
  discomfort: ScoreComparison;
  dailyFunctioning: ScoreComparison;
}

export interface HistoricalPattern {
  bodyRegion: string;
  symptom: string;
  observationCount: number;
  isRecurring: boolean;
  firstObservedAt: string;
  latestObservedAt: string;
  daysSinceFirstObservation: number;
  observationIds: string[];
  unresolvedObservationIds: string[];
  discomfort: ScoreComparison;
  dailyFunctioning: ScoreComparison;
}

export interface OrganizedReminders {
  upcoming: FollowUpReminder[];
  due: FollowUpReminder[];
  completed: FollowUpReminder[];
  cancelled: FollowUpReminder[];
}

export interface FollowUpCompletion {
  completedCount: number;
  dueCount: number;
  upcomingCount: number;
  cancelledCount: number;
  completionRate: number | null;
}

export type Granularity = 'weekly' | 'monthly' | 'yearly';
export type WellnessMetric = 'mobility' | 'energy' | 'sleepQuality' | 'physicalComfort' | 'dailyFunctioning';

export interface MetricAverage {
  average: number | null;
  sampleCount: number;
}

export interface AnalyticsPoint {
  periodStart: string;
  wellness: Record<WellnessMetric, MetricAverage>;
  observationCount: number;
  checkInCount: number;
  preventiveEngagementCount: number;
  followUps: Omit<FollowUpCompletion, 'upcomingCount'>;
}

export interface ConsultationOptions {
  bodyRegions?: readonly string[];
  questions?: readonly string[];
}

export interface ConsultationReport {
  source: 'patient-reported';
  asOf: string;
  selectedBodyRegions: string[];
  regions: Array<{
    bodyRegion: string;
    patterns: HistoricalPattern[];
    observations: ObservationProgression[];
  }>;
  timeline: TimelineEvent[];
  questionsForHealthcareProfessional: string[];
}

export interface TimelineEvent extends ProgressionEntry {
  observationId: string;
  bodyRegion: string;
  symptom: string;
}

export interface BodyMapIndicator {
  bodyRegion: string;
  recordedCount: number;
  resolvedCount: number;
  unresolvedCount: number;
  observationsWithStatusConflicts: number;
  latestRecordedAt: string;
  reportedTrend: ReportedTrend | null;
}

export interface FunctionalTrend extends ScoreComparison {
  firstPeriod: string | null;
  latestPeriod: string | null;
  populatedPeriods: number;
}

export type WellnessReference =
  | { source: 'wellness' | 'observation'; id: string }
  | { source: 'check-in'; id: string; observationId: string };

export interface SnapshotOptions {
  granularity?: Granularity;
  consultation?: ConsultationOptions;
}

export interface LongitudinalSnapshot {
  source: 'patient-reported';
  asOf: string;
  dashboard: {
    granularity: Granularity;
    periods: AnalyticsPoint[];
    functionalTrends: Record<WellnessMetric, FunctionalTrend>;
    followUpCompletion: FollowUpCompletion;
  };
  bodyMap: BodyMapIndicator[];
  timeline: TimelineEvent[];
  recurring: HistoricalPattern[];
  followUps: ObservationProgression[];
  reminders: OrganizedReminders;
  consultationReport: ConsultationReport;
  wellnessSources: Record<string, WellnessReference[]>;
}
