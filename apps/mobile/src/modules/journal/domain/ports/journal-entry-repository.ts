import type { CreatedJournalEntry, NewJournalEntry } from '../entities/journal-entry';
import type { JournalWeek } from '../entities/journal-week';

export interface JournalEntryRepository {
  /**
   * The ISO week (Monday to Sunday) holding `day` (YYYY-MM-DD, any day, past
   * weeks included). Throws `JournalError`: `CHILD_NOT_FOUND`,
   * `VALIDATION_FAILED` for a day that isn't a calendar date.
   */
  findWeek(childId: string, day: string): Promise<JournalWeek>;
  /**
   * Keeps the entry on the day the client gives (`POST /journal/entries`);
   * the backend then awards the evening badges the streak earns. Throws
   * `JournalError`: `ENTRY_ALREADY_EXISTS` if the child already has an entry
   * that day, `DATE_OUT_OF_RANGE` for a day more than one day away from the
   * UTC date, `UNKNOWN_EMOTION`, `CHILD_NOT_FOUND`, `VALIDATION_FAILED`.
   */
  create(entry: NewJournalEntry): Promise<CreatedJournalEntry>;
  /**
   * Consecutive evenings with an entry, counted back from `today` (the
   * family's local day, YYYY-MM-DD) or from the day before while tonight's
   * ritual is still to do; 0 once an evening is missed.
   */
  countEveningStreak(childId: string, today: string): Promise<number>;
}
