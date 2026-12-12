import type { HistoryInput, Observation, ObservationProgression, ProgressionEntry, RecordedDate } from './types.js';

const datePattern = /^(\d{4})-(\d{2})-(\d{2})(?:T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d))?$/;

export function timestamp(value: unknown): number | null {
  if (typeof value !== 'string' || !datePattern.test(value)) return null;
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

export const iso = (time: number): string => new Date(time).toISOString();
export const text = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
export const score = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 10 ? value : null;

export interface Dated<T> {
  row: T;
  time: number;
}

export function datedRows<T extends { id: string }>(
  rows: readonly T[], getDate: (row: T) => unknown, cutoff: number,
): Dated<T>[] {
  const result = new Map<string, Dated<T>>();
  for (const row of rows) {
    if (!row || !text(row.id) || result.has(row.id)) continue;
    const time = timestamp(getDate(row));
    if (time !== null && time <= cutoff) result.set(row.id, { row, time });
  }
  return [...result.values()].sort((a, b) => a.time - b.time);
}

export type Timeline = Omit<ObservationProgression, 'discomfort' | 'dailyFunctioning'>;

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

export function buildTimelines(input: HistoryInput, cutoff: number): Timeline[] {
  const observations = datedRows(
    input.observations.filter((row) => row && text(row.bodyRegion) && text(row.symptom)),
    (row) => row.observedAt, cutoff,
  );
  const byId = new Map(observations.map(({ row }) => [row.id, [] as NonNullable<HistoryInput['checkIns']>[number][]]));
  for (const checkIn of input.checkIns ?? []) {
    if (checkIn) byId.get(checkIn.observationId)?.push(checkIn);
  }
  return observations.map(({ row, time }) => {
    const checkIns = byId.get(row.id)!;
    const history = [entry('observation', time, row)];
    let status = history[0]!.reportedStatus ?? 'unresolved';
    for (const checkIn of datedRows(checkIns, (response) => {
      const date = timestamp(response.recordedAt);
      return date !== null && date >= time ? response.recordedAt : undefined;
    }, cutoff)) {
      const response = entry('check-in', checkIn.time, checkIn.row);
      status = response.reportedStatus ?? status;
      history.push(response);
    }
    const onset = timestamp(row.reportedOnsetAt);
    return {
      observationId: row.id,
      bodyRegion: text(row.bodyRegion),
      symptom: text(row.symptom),
      status,
      reportedOnsetAt: onset !== null && onset <= time ? iso(onset) : null,
      reportedFrequency: text(row.reportedFrequency) || null,
      history,
    };
  });
}
