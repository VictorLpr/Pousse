import type { JournalWeek } from '@/modules/journal/domain/entities/journal-week';
import {
  journalEntryFromDto,
  type JournalEntryDto,
} from '@/modules/journal/infrastructure/http/journal-entry-dto';

/** A week of the journal as `GET /journal/week` returns it. */
export interface JournalWeekDto {
  readonly weekStart: string;
  readonly entries: readonly JournalEntryDto[];
  readonly hasEarlier: boolean;
}

export function journalWeekFromDto(dto: JournalWeekDto): JournalWeek {
  return {
    weekStart: dto.weekStart,
    entries: dto.entries.map(journalEntryFromDto),
    hasEarlier: dto.hasEarlier,
  };
}
