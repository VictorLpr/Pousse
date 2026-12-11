import { desc, eq } from 'drizzle-orm';

import type { PhotoInput } from '#/modules/memories/photo-schemas.js';
import type { DbExecutor } from '#/shared/db/client.js';
import { emotion, journalEntry, photo } from '#/shared/db/schema.js';

export type NewPhotoRow = Pick<
  typeof photo.$inferInsert,
  'childId' | 'journalEntryId' | 'takenOn' | 'fileName' | 'mimeType'
>;

/** A photo of the gallery, with its entry's emotion code when it is an entry's photo. */
export interface PhotoRow {
  readonly id: string;
  readonly childId: string;
  readonly fileName: string;
  readonly mimeType: PhotoInput['mimeType'];
  readonly takenOn: string;
  readonly journalEntryId: string | null;
  readonly emotionCode: string | null;
}

const photoColumns = {
  id: photo.id,
  childId: photo.childId,
  fileName: photo.fileName,
  mimeType: photo.mimeType,
  takenOn: photo.takenOn,
  journalEntryId: photo.journalEntryId,
  emotionCode: emotion.code,
};

/**
 * Data access for `photo`: a child's photos, at most one per journal entry.
 * It reads the entry's emotion to show it in the gallery, in the same query
 * (the journal attaches its photo through this module, so it can't be asked
 * back without a cycle), and never writes the journal's tables nor reads `child`:
 * whether a child belongs to the parent is the auth module's service to
 * answer (ADR-0006).
 */
export function createPhotoRepository(db: DbExecutor) {
  return {
    async insert(values: NewPhotoRow): Promise<{ id: string }> {
      const [row] = await db.insert(photo).values(values).returning({ id: photo.id });
      if (!row) throw new Error('Photo insert returned no row');
      return row;
    },

    async findById(id: string): Promise<PhotoRow | undefined> {
      const [row] = await db
        .select(photoColumns)
        .from(photo)
        .leftJoin(journalEntry, eq(photo.journalEntryId, journalEntry.id))
        .leftJoin(emotion, eq(journalEntry.emotionId, emotion.id))
        .where(eq(photo.id, id));
      return row;
    },

    /** A child's photos, newest day first, then newest added first. */
    listByChild(childId: string): Promise<PhotoRow[]> {
      return db
        .select(photoColumns)
        .from(photo)
        .leftJoin(journalEntry, eq(photo.journalEntryId, journalEntry.id))
        .leftJoin(emotion, eq(journalEntry.emotionId, emotion.id))
        .where(eq(photo.childId, childId))
        .orderBy(desc(photo.takenOn), desc(photo.createdAt), desc(photo.id));
    },

    async remove(id: string): Promise<void> {
      await db.delete(photo).where(eq(photo.id, id));
    },

    /** Adds the entry's photo, or replaces the one it has. */
    async saveForEntry(
      entry: { readonly id: string; readonly childId: string; readonly date: string },
      values: PhotoInput,
    ): Promise<void> {
      await db
        .insert(photo)
        .values({
          journalEntryId: entry.id,
          childId: entry.childId,
          takenOn: entry.date,
          ...values,
        })
        .onConflictDoUpdate({ target: photo.journalEntryId, set: values });
    },

    async removeForEntry(journalEntryId: string): Promise<void> {
      await db.delete(photo).where(eq(photo.journalEntryId, journalEntryId));
    },
  };
}

export type PhotoRepository = ReturnType<typeof createPhotoRepository>;
