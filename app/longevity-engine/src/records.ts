import type { CheckIn, HistoryInput, Observation, ObservationProgression, ObservationStatus, ProgressionEntry, RecordedDate, TimelineEvent } from './types.ts';

const datePattern = /^\d{4}-\d{2}-\d{2}(?:T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d))?$/;

export function timestamp(value: unknown): number | null {
  if (typeof value !== 'string' || value !== value.trim() || !datePattern.test(value)) return null;
  const day = value.slice(0, 10);
  const midnight = new Date(day);
  if (!Number.isFinite(midnight.getTime()) || midnight.toISOString().slice(0, 10) !== day) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : null;
}

export function asOfTime(value: RecordedDate): number {
  const time = timestamp(value);
  if (time === null) throw new RangeError('asOf must be a valid calendar date or timestamp with an explicit offset');
  return time;
}

export function assertObject(value: unknown, name: string): void {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${name} must be an object`);
  }
}

export function records<T>(values: readonly T[], name: string): readonly T[] {
  if (!Array.isArray(values)) throw new TypeError(`${name} must be an array`);
  return values;
}

export const iso = (time: number): string => new Date(time).toISOString();
export const text = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
export const score = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 10 ? value : null;

interface Dated<T> {
  row: T;
  time: number;
}

export function datedRows<T extends { id: string }>(
  rows: readonly T[], getDate: (row: T) => unknown, cutoff: number, earliest = -Infinity,
): Dated<T>[] {
  const result = new Map<string, Dated<T>>();
  for (const row of rows) {
    if (!row || !text(row.id) || result.has(row.id)) continue;
    const time = timestamp(getDate(row));
    if (time !== null && time >= earliest && time <= cutoff) result.set(row.id, { row, time });
  }
  return [...result.values()].sort((a, b) => a.time - b.time);
}

export type Timeline = Omit<ObservationProgression, 'discomfort' | 'dailyFunctioning' | 'history'> & {
  history: [ProgressionEntry, ...ProgressionEntry[]];
};

function entry(
  source: ProgressionEntry['source'], time: number,
  row: Pick<Observation, 'id' | 'discomfort' | 'dailyFunctioning' | 'status' | 'reportedTrend' | 'note'>,
): ProgressionEntry {
  const { reportedTrend } = row;
  return {
    source,
    id: row.id,
    recordedAt: iso(time),
    discomfort: score(row.discomfort),
    dailyFunctioning: score(row.dailyFunctioning),
    reportedStatus: row.status === 'resolved' || row.status === 'unresolved' ? row.status : null,
    reportedTrend: reportedTrend === 'improving' || reportedTrend === 'unchanged' || reportedTrend === 'worsening'
      ? reportedTrend : null,
    note: text(row.note) || null,
  };
}

function resolveStatus(history: Timeline['history'], statusEntry?: Pick<ProgressionEntry, 'recordedAt' | 'reportedStatus'>): Pick<Timeline, 'status' | 'statusConflictsAt'> {
  let status: ObservationStatus = 'unresolved';
  const byTime = new Map<string, Set<ObservationStatus>>();
  for (const { recordedAt, reportedStatus } of statusEntry ? [...history, statusEntry] : history) {
    if (!reportedStatus) continue;
    const statuses = byTime.get(recordedAt) ?? new Set();
    statuses.add(reportedStatus);
    byTime.set(recordedAt, statuses);
  }
  const statusConflictsAt: string[] = [];
  for (const [recordedAt, statuses] of [...byTime].sort(([a], [b]) => Date.parse(a) - Date.parse(b))) {
    if (statuses.size > 1) statusConflictsAt.push(recordedAt);
    else status = statuses.has('resolved') ? 'resolved' : 'unresolved';
  }
  return { status, statusConflictsAt };
}

export function buildTimelines(input: HistoryInput, cutoff: number): Timeline[] {
  assertObject(input, 'input');
  const observations = datedRows(
    records(input.observations, 'observations').filter((row) => row && text(row.bodyRegion) && text(row.symptom)),
    (row) => row.observedAt, cutoff,
  );
  const byId = new Map(observations.map(({ row }): [string, CheckIn[]] => [row.id, []]));
  for (const checkIn of records(input.checkIns ?? [], 'checkIns')) {
    if (checkIn) byId.get(checkIn.observationId)?.push(checkIn);
  }
  return observations.map(({ row, time }) => {
    const history: Timeline['history'] = [entry('observation', time, row)];
    const checkIns = datedRows(byId.get(row.id)!, (response) => response.recordedAt, cutoff, time);
    for (const checkIn of checkIns) history.push(entry('check-in', checkIn.time, checkIn.row));
    const onset = timestamp(row.reportedOnsetAt);
    const statusTime = timestamp(row.recordedStatus?.recordedAt);
    const reportedStatus = row.recordedStatus?.status;
    const statusEntry = statusTime !== null && statusTime >= time && statusTime <= cutoff &&
      (reportedStatus === 'resolved' || reportedStatus === 'unresolved')
      ? { recordedAt: iso(statusTime), reportedStatus } : undefined;
    return {
      observationId: row.id,
      bodyRegion: text(row.bodyRegion),
      symptom: text(row.symptom),
      ...resolveStatus(history, statusEntry),
      reportedOnsetAt: onset !== null && onset <= time ? iso(onset) : null,
      reportedFrequency: text(row.reportedFrequency) || null,
      history,
    };
  });
}

export function chronologicalTimeline(timelines: readonly ObservationProgression[]): TimelineEvent[] {
  return timelines.flatMap(({ observationId, bodyRegion, symptom, history }) =>
    history.map((row) => ({ ...row, observationId, bodyRegion, symptom })),
  ).sort((a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt) ||
    Number(a.source === 'check-in') - Number(b.source === 'check-in'));
}
