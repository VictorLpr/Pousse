import type { JournalWeek } from '@/modules/journal/domain/entities/journal-week';
import type { JournalEntryRepository } from '@/modules/journal/domain/ports/journal-entry-repository';

/** One week of a child's journal, read from the backend. */
export class GetJournalWeek {
  constructor(private readonly journal: JournalEntryRepository) {}

  /** `day` is any day of the week to read (YYYY-MM-DD), usually the family's local today. */
  execute(childId: string, day: string): Promise<JournalWeek> {
    return this.journal.findWeek(childId, day);
  }
}
