import type { PhotoMemory } from '@/modules/memories/domain/entities/photo-memory';
import type { PhotoMemoryRepository } from '@/modules/memories/domain/ports/photo-memory-repository';
import { memoriesErrorOf } from '@/modules/memories/infrastructure/http/memories-api-error';
import {
  photoMemoryFromDto,
  type PhotoMemoryDto,
} from '@/modules/memories/infrastructure/http/photo-memory-dto';
import type { HttpClient } from '@/shared/infrastructure/http/http-client';

/** The gallery on the API (`/memories/photos`), for the signed-in parent. */
export class HttpPhotoMemoryRepository implements PhotoMemoryRepository {
  constructor(private readonly http: HttpClient) {}

  async findByChildId(childId: string): Promise<PhotoMemory[]> {
    const query = new URLSearchParams({ childId });
    try {
      const photos = await this.http.get<PhotoMemoryDto[]>(`/memories/photos?${query}`);
      return photos.map(photoMemoryFromDto);
    } catch (error) {
      throw memoriesErrorOf(error);
    }
  }
}
