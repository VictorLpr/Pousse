import type { ChildService } from '#/modules/auth/index.js';
import { createPhotoRepository, type PhotoRow } from '#/modules/memories/photo-repository.js';
import type { AddPhotoInput, PhotoInput, PhotoResponse } from '#/modules/memories/photo-schemas.js';
import type { Db, DbExecutor } from '#/shared/db/client.js';
import { AppError, NotFoundError } from '#/shared/errors/index.js';

function toResponse(row: PhotoRow): PhotoResponse {
  return {
    id: row.id,
    childId: row.childId,
    fileName: row.fileName,
    mimeType: row.mimeType,
    takenOn: row.takenOn,
    journalEntryId: row.journalEntryId,
    emotionCode: row.emotionCode,
  };
}

function photoNotFound(id: string): NotFoundError {
  return new NotFoundError('PHOTO_NOT_FOUND', `Photo not found: ${id}`);
}

/** The journal entry a photo illustrates, as the journal hands it over. */
export interface EntryOfPhoto {
  readonly id: string;
  readonly childId: string;
  /** The entry's day, which becomes the photo's. */
  readonly date: string;
}

/**
 * A child's photos (ADR-0004: only the file name reaches the server). The
 * gallery lists, adds and removes them; the journal attaches the evening's
 * photo to its entry through `saveForEntry` and `removeForEntry`, on the
 * transaction it writes the entry in, so an entry and its photo are written
 * together. Whether a child belongs to the parent is asked to the auth
 * module's service (ADR-0006).
 */
export function createPhotoService(db: Db, { children }: { readonly children: ChildService }) {
  const photos = createPhotoRepository(db);

  /** The photo, once its child is known to belong to the parent. */
  async function findOwnPhoto(parentId: string, id: string): Promise<PhotoRow> {
    const photo = await photos.findById(id);
    if (!photo) throw photoNotFound(id);
    try {
      await children.get(parentId, photo.childId);
    } catch (error) {
      // Another parent's photo: don't reveal that it exists.
      if (error instanceof AppError && error.code === 'CHILD_NOT_FOUND') throw photoNotFound(id);
      throw error;
    }
    return photo;
  }

  return {
    /** The child's photos, newest first, entry photos with their emotion. */
    async list(parentId: string, childId: string): Promise<PhotoResponse[]> {
      await children.get(parentId, childId);
      return (await photos.listByChild(childId)).map(toResponse);
    },

    /** Adds a photo to the gallery on its own, without a journal entry. */
    async add(parentId: string, input: AddPhotoInput): Promise<PhotoResponse> {
      await children.get(parentId, input.childId);
      const values = {
        childId: input.childId,
        takenOn: input.takenOn,
        fileName: input.fileName,
        mimeType: input.mimeType,
      };
      const { id } = await photos.insert({ ...values, journalEntryId: null });
      return { id, ...values, journalEntryId: null, emotionCode: null };
    },

    /** Removes a photo from the gallery; an entry's photo leaves its entry, which stays. */
    async remove(parentId: string, id: string): Promise<void> {
      await findOwnPhoto(parentId, id);
      await photos.remove(id);
    },

    /** Adds the entry's photo, or replaces the one it has, on the journal's transaction. */
    async saveForEntry(tx: DbExecutor, entry: EntryOfPhoto, photo: PhotoInput): Promise<void> {
      await createPhotoRepository(tx).saveForEntry(entry, photo);
    },

    /** Removes the entry's photo, if any, on the journal's transaction. */
    async removeForEntry(tx: DbExecutor, journalEntryId: string): Promise<void> {
      await createPhotoRepository(tx).removeForEntry(journalEntryId);
    },
  };
}

export type PhotoService = ReturnType<typeof createPhotoService>;
