import type { PhotoMemory } from '@/modules/memories/domain/entities/photo-memory';
import type { PhotoMemoryRepository } from '@/modules/memories/domain/ports/photo-memory-repository';

/** The child's gallery, read from the backend. */
export class GetPhotoMemories {
  constructor(private readonly photos: PhotoMemoryRepository) {}

  execute(childId: string): Promise<PhotoMemory[]> {
    return this.photos.findByChildId(childId);
  }
}
