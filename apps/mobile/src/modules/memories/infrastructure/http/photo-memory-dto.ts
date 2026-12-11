import type {
  PhotoMemory,
  PhotoMemoryMimeType,
} from '@/modules/memories/domain/entities/photo-memory';

/** A photo as `GET /memories/photos` returns it. */
export interface PhotoMemoryDto {
  readonly id: string;
  readonly childId: string;
  readonly fileName: string;
  readonly mimeType: PhotoMemoryMimeType;
  readonly takenOn: string;
  readonly journalEntryId: string | null;
  readonly emotionCode: string | null;
}

export function photoMemoryFromDto(dto: PhotoMemoryDto): PhotoMemory {
  return {
    id: dto.id,
    childId: dto.childId,
    fileName: dto.fileName,
    mimeType: dto.mimeType,
    takenOn: dto.takenOn,
    journalEntryId: dto.journalEntryId,
    emotionCode: dto.emotionCode,
  };
}
