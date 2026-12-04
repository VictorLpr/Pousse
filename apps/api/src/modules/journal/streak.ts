import { addDays } from '#/shared/dates/days.js';

/**
 * Consecutive evenings with an entry, counted back from `today`, or from the
 * day before while tonight's ritual is still to do; 0 once an evening is
 * missed. Same rule as the mobile client's fake backend.
 */
export function countEveningStreak(entryDates: Iterable<string>, today: string): number {
  const days = new Set(entryDates);
  let cursor = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
