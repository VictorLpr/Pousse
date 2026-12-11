import type { Emotion } from '@/modules/journal/domain/entities/emotion';
import {
  JOURNAL_TEXT_MAX_LENGTH,
  type AwardedBadge,
  type CreatedJournalEntry,
  type JournalEntry,
  type NewJournalEntry,
} from '@/modules/journal/domain/entities/journal-entry';
import type { JournalWeek } from '@/modules/journal/domain/entities/journal-week';
import { PHOTO_MIME_TYPES, type EntryPhoto } from '@/modules/journal/domain/entities/photo';
import { JournalError } from '@/modules/journal/domain/errors/journal-error';
import type { JournalEntryRepository } from '@/modules/journal/domain/ports/journal-entry-repository';
import type { IdGenerator } from '@/shared/infrastructure/ids/id-generator';
import {
  daysBetween,
  isCalendarDate,
  mondayOf,
  previousDay,
  utcDay,
} from '@/shared/infrastructure/time/calendar-day';
import type { Clock } from '@/shared/infrastructure/time/clock';

/** The API refuses a day further than this from its UTC date: it can't be anyone's today. */
const MAX_DAYS_FROM_UTC = 1;
const PHOTO_FILE_NAME_MAX_LENGTH = 255;
const DAYS_PER_WEEK = 7;
/** The days a week can be read for, as the API bounds them: four-digit years only. */
const FIRST_DAY = '0001-01-01';
const END_DAY = '9999-01-01';

/**
 * Fake journal API (`/journal/week`, `/journal/entries`, `/journal/streak`): same rules,
 * codes and English messages, and a new entry awards the evening badges its
 * streak earns. The family's local day always comes from the client; the
 * clock only bounds it and stamps `createdAt`.
 */
export class InMemoryJournalEntryRepository implements JournalEntryRepository {
  private readonly entriesById = new Map<string, JournalEntry>();

  constructor(
    seed: readonly JournalEntry[],
    private readonly emotions: readonly Emotion[],
    /** Whether the child exists: the API asks the auth module (ADR-0006). */
    private readonly childExists: (childId: string) => Promise<boolean>,
    /**
     * Awards the evening badges this streak earns and returns only the new
     * ones: on the API, the challenges module's badge service does it.
     */
    private readonly awardEveningBadges: (childId: string, streak: number) => AwardedBadge[],
    /**
     * Keeps an entry's photo in the gallery: on the API, the journal hands it
     * to the memories module's photo service.
     */
    private readonly keepEntryPhoto: (entry: JournalEntry, photo: EntryPhoto) => void,
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
  ) {
    seed.forEach((entry) => this.keep(entry));
  }

  async findWeek(childId: string, day: string): Promise<JournalWeek> {
    if (!isCalendarDate(day) || day < FIRST_DAY || day >= END_DAY) {
      throw new JournalError('VALIDATION_FAILED', `Invalid day: ${day}`);
    }
    await this.assertChildExists(childId);

    const weekStart = mondayOf(day);
    const entries = this.entriesOf(childId);
    return {
      weekStart,
      entries: entries
        .filter((entry) => {
          const offset = daysBetween(weekStart, entry.date);
          return offset >= 0 && offset < DAYS_PER_WEEK;
        })
        .sort((a, b) => b.date.localeCompare(a.date)),
      hasEarlier: entries.some((entry) => entry.date < weekStart),
    };
  }

  async create(newEntry: NewJournalEntry): Promise<CreatedJournalEntry> {
    const text = newEntry.text.trim();
    this.assertValidInput({ ...newEntry, text });
    await this.assertChildExists(newEntry.childId);
    this.assertNearToday(newEntry.date);
    if (!this.emotions.some((emotion) => emotion.code === newEntry.emotionCode)) {
      throw new JournalError('UNKNOWN_EMOTION', `Unknown emotion: ${newEntry.emotionCode}`);
    }
    if (this.entriesOf(newEntry.childId).some((entry) => entry.date === newEntry.date)) {
      throw new JournalError(
        'ENTRY_ALREADY_EXISTS',
        `Child ${newEntry.childId} already has a journal entry on ${newEntry.date}`,
      );
    }

    const entry: JournalEntry = {
      ...newEntry,
      text,
      id: this.idGenerator.next(),
      createdAt: this.clock.now(),
    };
    this.keep(entry);
    const streak = this.streakEndingOn(entry.childId, entry.date);
    return { ...entry, awardedBadges: this.awardEveningBadges(entry.childId, streak) };
  }

  async countEveningStreak(childId: string, today: string): Promise<number> {
    if (!isCalendarDate(today)) {
      throw new JournalError('VALIDATION_FAILED', `Invalid day: ${today}`);
    }
    await this.assertChildExists(childId);
    this.assertNearToday(today);

    const hasEntryToday = this.entriesOf(childId).some((entry) => entry.date === today);
    return this.streakEndingOn(childId, hasEntryToday ? today : previousDay(today));
  }

  /** Consecutive days with an entry, counted back from `day`; 0 if `day` has none. */
  private streakEndingOn(childId: string, day: string): number {
    const daysWithEntry = new Set(this.entriesOf(childId).map((entry) => entry.date));
    let cursor = day;
    let streak = 0;
    while (daysWithEntry.has(cursor)) {
      streak += 1;
      cursor = previousDay(cursor);
    }
    return streak;
  }

  /**
   * Adapter-only: every entry of the child, newest day first. On the API,
   * the child data export reads them through the journal's entry service.
   */
  listByChild(childId: string): JournalEntry[] {
    return this.entriesOf(childId).sort((a, b) => b.date.localeCompare(a.date));
  }

  private keep(entry: JournalEntry): void {
    this.entriesById.set(entry.id, entry);
    if (entry.photo) {
      this.keepEntryPhoto(entry, entry.photo);
    }
  }

  private entriesOf(childId: string): JournalEntry[] {
    return [...this.entriesById.values()].filter((entry) => entry.childId === childId);
  }

  /** The request body's checks, answered 400 `VALIDATION_FAILED` by the API. */
  private assertValidInput({ text, date, photo }: NewJournalEntry): void {
    if (text.length === 0 || text.length > JOURNAL_TEXT_MAX_LENGTH) {
      throw new JournalError(
        'VALIDATION_FAILED',
        `Text must be 1 to ${JOURNAL_TEXT_MAX_LENGTH} characters`,
      );
    }
    if (!isCalendarDate(date)) {
      throw new JournalError('VALIDATION_FAILED', `Invalid date: ${date}`);
    }
    if (photo) {
      this.assertValidPhoto(photo);
    }
  }

  private assertValidPhoto({ fileName, mimeType }: EntryPhoto): void {
    if (
      fileName.length === 0 ||
      fileName.length > PHOTO_FILE_NAME_MAX_LENGTH ||
      /[/\\]/.test(fileName)
    ) {
      throw new JournalError(
        'VALIDATION_FAILED',
        'A photo file name, not a path: 1 to 255 characters, no slash nor backslash',
      );
    }
    if (!PHOTO_MIME_TYPES.includes(mimeType)) {
      throw new JournalError('VALIDATION_FAILED', `Photo type not allowed: ${mimeType}`);
    }
  }

  private async assertChildExists(childId: string): Promise<void> {
    if (!(await this.childExists(childId))) {
      throw new JournalError('CHILD_NOT_FOUND', `Child not found: ${childId}`);
    }
  }

  private assertNearToday(date: string): void {
    const utcToday = utcDay(this.clock.now());
    if (Math.abs(daysBetween(utcToday, date)) > MAX_DAYS_FROM_UTC) {
      throw new JournalError(
        'DATE_OUT_OF_RANGE',
        `Date ${date} is more than ${MAX_DAYS_FROM_UTC} day away from ${utcToday} (UTC)`,
      );
    }
  }
}
