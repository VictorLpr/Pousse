import type { EntryPhoto } from '@/modules/journal/domain/entities/photo';

/**
 * The file name of the photo picker's stand-in: until photos are written to the
 * device (sprint 6), it is the only picture this device can hold.
 */
const PLACEHOLDER_FILE_NAME = 'photo-placeholder';

/**
 * Whether this device holds the entry's picture (ADR-0004): the API only
 * knows its file name, so an entry kept on another device has none here.
 * To be replaced by a real lookup in the documents directory in sprint 6.
 */
export function isPhotoOnDevice(photo: EntryPhoto): boolean {
  return photo.fileName === PLACEHOLDER_FILE_NAME;
}

/** What a screen reader hears about the entry's photo, if any. */
export function entryPhotoDescription(photo: EntryPhoto | null): string | null {
  if (!photo) {
    return null;
  }
  return isPhotoOnDevice(photo) ? 'avec une photo' : 'photo absente de cet appareil';
}
