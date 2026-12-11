import type { PhotoMemory } from '@/modules/memories/domain/entities/photo-memory';

/** The local calendar day `days` days ago (YYYY-MM-DD). */
function dayOf(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * The demo's photos added on their own, without an entry. The photos of the
 * demo's journal entries reach the gallery through the journal's fake backend.
 */
export const seedPhotoMemories: readonly PhotoMemory[] = [
  {
    id: 'photo-1',
    childId: 'child-lea',
    fileName: 'balade-foret.jpg',
    mimeType: 'image/jpeg',
    takenOn: dayOf(4),
    journalEntryId: null,
    emotionCode: null,
  },
];
