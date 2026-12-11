import type { JournalEntry } from './journal-entry';

/**
 * One ISO week of a child's journal, Monday to Sunday, as
 * `GET /journal/week` returns it.
 */
export interface JournalWeek {
  /** The week's Monday (YYYY-MM-DD). */
  readonly weekStart: string;
  /** At most one entry per day, newest day first. */
  readonly entries: readonly JournalEntry[];
  /** Whether the child has an entry before `weekStart`: a previous week to go back to. */
  readonly hasEarlier: boolean;
}

export const DAYS_PER_WEEK = 7;

const DAY_MS = 86_400_000;

/** `day` (YYYY-MM-DD) moved by `days`, computed in UTC like the API's calendar days. */
function shiftDay(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Monday of the ISO week holding `day`, as the API's `weekStart`. */
export function weekStartOf(day: string): string {
  const daysSinceMonday = (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
  return shiftDay(day, -daysSinceMonday);
}

/** Monday of the week before the one starting on `weekStart`. */
export function previousWeekStart(weekStart: string): string {
  return shiftDay(weekStart, -DAYS_PER_WEEK);
}

/** Monday of the week after the one starting on `weekStart`. */
export function nextWeekStart(weekStart: string): string {
  return shiftDay(weekStart, DAYS_PER_WEEK);
}

/** Whether the week starting on `weekStart` holds `today` or a later day: none to read after it. */
export function isCurrentWeek(weekStart: string, today: string): boolean {
  return nextWeekStart(weekStart) > today;
}
