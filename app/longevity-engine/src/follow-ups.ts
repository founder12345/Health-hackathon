import { asOfTime, datedRows, iso, records, text, timestamp, type Timeline } from './records.js';
import type { FollowUpCompletion, FollowUpReminder, OrganizedReminders, RecordedDate } from './types.js';

export function groupReminders(
  reminders: readonly FollowUpReminder[], cutoff: number, timelines?: readonly Timeline[],
): OrganizedReminders {
  const groups: OrganizedReminders = { upcoming: [], due: [], completed: [], cancelled: [] };
  const observations = timelines && new Map(timelines.map(({ observationId, history }) =>
    [observationId, Date.parse(history[0].recordedAt)],
  ));
  const eligible = records(reminders, 'reminders').filter((row) => row && text(row.observationId) &&
    (row.status === 'pending' || row.status === 'completed' || row.status === 'cancelled'));
  const scheduledDate = (row: FollowUpReminder) => {
    if (!observations) return row.scheduledFor;
    const start = observations.get(row.observationId);
    const scheduled = timestamp(row.scheduledFor);
    return start !== undefined && scheduled !== null && scheduled >= start ? row.scheduledFor : undefined;
  };
  for (const { row, time } of datedRows(eligible, scheduledDate, Infinity)) {
    const value = { id: row.id, observationId: row.observationId, scheduledFor: iso(time) };
    const earliest = observations?.get(row.observationId) ?? -Infinity;
    const completionTime = timestamp(row.completedAt);
    const cancellationTime = timestamp(row.cancelledAt);
    if (row.status === 'cancelled' &&
        (row.cancelledAt == null || (cancellationTime !== null && cancellationTime >= earliest && cancellationTime <= cutoff))) {
      groups.cancelled.push({
        ...value, status: 'cancelled', completedAt: null,
        ...(cancellationTime === null ? {} : { cancelledAt: iso(cancellationTime) }),
      });
    } else if (row.status === 'completed' && completionTime !== null && completionTime >= earliest && completionTime <= cutoff) {
      groups.completed.push({ ...value, status: 'completed', completedAt: iso(completionTime) });
    } else {
      const bucket = time <= cutoff ? groups.due : groups.upcoming;
      bucket.push({ ...value, status: 'pending', completedAt: null });
    }
  }
  return groups;
}

export function organizeFollowUps(reminders: readonly FollowUpReminder[], asOf: RecordedDate): OrganizedReminders {
  return groupReminders(reminders, asOfTime(asOf));
}

export function summarizeCompletion(groups: OrganizedReminders): FollowUpCompletion {
  const completedCount = groups.completed.length;
  const dueCount = groups.due.length;
  const denominator = completedCount + dueCount;
  return {
    completedCount,
    dueCount,
    upcomingCount: groups.upcoming.length,
    cancelledCount: groups.cancelled.length,
    completionRate: denominator ? completedCount / denominator : null,
  };
}

export function calculateFollowUpCompletion(reminders: readonly FollowUpReminder[], asOf: RecordedDate): FollowUpCompletion {
  return summarizeCompletion(organizeFollowUps(reminders, asOf));
}
