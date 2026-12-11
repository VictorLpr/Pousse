import type { PhotoMemory } from '../entities/photo-memory';

export interface PhotoMemoryRepository {
  /**
   * A child's gallery: the photos of its journal entries and those added on
   * their own, newest day first, then the latest added first. Throws
   * `MemoriesError`: `CHILD_NOT_FOUND`.
   */
  findByChildId(childId: string): Promise<PhotoMemory[]>;
}
