/** The picture types the API accepts for a photo. */
export type PhotoMemoryMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

/**
 * A photo of the child's gallery, as `GET /memories/photos` returns it: the
 * picture stays on the device (ADR-0004), only its file name and type are
 * known. A journal entry's photo carries that entry and its emotion; a photo
 * added on its own has neither.
 */
export interface PhotoMemory {
  readonly id: string;
  readonly childId: string;
  readonly fileName: string;
  readonly mimeType: PhotoMemoryMimeType;
  /** The family's local day the photo belongs to (YYYY-MM-DD). */
  readonly takenOn: string;
  readonly journalEntryId: string | null;
  /** The entry's emotion code (`proud`…), `null` for a photo without an entry. */
  readonly emotionCode: string | null;
}
