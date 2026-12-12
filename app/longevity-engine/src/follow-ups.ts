import { asOfTime, datedRows, iso, text, timestamp } from './records.js';
import type { FollowUpCompletion, FollowUpReminder, OrganizedReminders, RecordedDate } from './types.js';

export function groupReminders(reminders: readonly FollowUpReminder[], cutoff: number): OrganizedReminders {
  const groups: OrganizedReminders = { upcoming: [], due: [], completed: [], cancelled: [] };
  const eligible = reminders.filter((row) => row && text(row.observationId) &&
    (row.status === 'pending' || row.status === 'completed' || row.status === 'cancelled'));
  for (const { row, time } of datedRows(eligible, (reminder) => reminder.scheduledFor, Infinity)) {
    const scheduledFor = iso(time);
    const completionTime = timestamp(row.completedAt);
    if (row.status === 'cancelled') {
      groups.cancelled.push({ ...row, scheduledFor, completedAt: null });
    } else if (row.status === 'completed' && completionTime !== null && completionTime <= cutoff) {
      groups.completed.push({ ...row, scheduledFor, completedAt: iso(completionTime) });
    } else {
      const bucket = time <= cutoff ? groups.due : groups.upcoming;
      bucket.push({ ...row, scheduledFor, status: 'pending', completedAt: null });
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
