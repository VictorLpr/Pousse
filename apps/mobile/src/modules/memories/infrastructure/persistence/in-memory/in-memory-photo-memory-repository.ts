import type { PhotoMemory } from '@/modules/memories/domain/entities/photo-memory';
import { MemoriesError } from '@/modules/memories/domain/errors/memories-error';
import type { PhotoMemoryRepository } from '@/modules/memories/domain/ports/photo-memory-repository';
import type { IdGenerator } from '@/shared/infrastructure/ids/id-generator';

/** A journal entry's photo, as the journal hands it to the gallery. */
export type EntryPhotoMemory = Omit<PhotoMemory, 'id'>;

/**
 * Fake gallery API (`/memories/photos`): same order and codes. Like the
 * API's photo service, it also keeps the photos the journal hands it when an
 * entry with a photo is written.
 */
export class InMemoryPhotoMemoryRepository implements PhotoMemoryRepository {
  /** In the order they were added: the tie-break of two photos of the same day. */
  private readonly photos: PhotoMemory[] = [];

  constructor(
    seed: readonly PhotoMemory[],
    /** Whether the child exists: the API asks the auth module (ADR-0006). */
    private readonly childExists: (childId: string) => Promise<boolean>,
    private readonly idGenerator: IdGenerator,
  ) {
    this.photos.push(...seed);
  }

  async findByChildId(childId: string): Promise<PhotoMemory[]> {
    if (!(await this.childExists(childId))) {
      throw new MemoriesError('CHILD_NOT_FOUND', `Child not found: ${childId}`);
    }
    return this.photos
      .filter((photo) => photo.childId === childId)
      .reverse()
      .sort((a, b) => b.takenOn.localeCompare(a.takenOn));
  }

  /** On the API, `PhotoService.saveForEntry`, called by the journal. */
  saveForEntry(photo: EntryPhotoMemory): void {
    this.photos.push({ ...photo, id: this.idGenerator.next() });
  }
}
