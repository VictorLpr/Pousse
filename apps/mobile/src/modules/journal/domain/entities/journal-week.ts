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
