import { z } from 'zod';

/** The photo types the database takes (`photo_mime_type_allowed`). */
export const photoMimeType = z.enum(['image/jpeg', 'image/png', 'image/webp']);

/**
 * A photo as the API knows it: the picture stays on the device (ADR-0004).
 * Only the file name is kept, never a path — an absolute iOS or Android path
 * changes between installs, a `file://` URI or a Windows path is a path too —
 * so a slash or a backslash is refused.
 */
export const photoInput = z.object({
  fileName: z
    .string()
    .min(1)
    .max(255)
    .regex(/^[^/\\]+$/, { error: 'A file name, not a path: no slash nor backslash' }),
  mimeType: photoMimeType,
});

export type PhotoInput = z.infer<typeof photoInput>;

/**
 * A photo added to the gallery on its own, without a journal entry. The day
 * is the family's local day the photo belongs to; a gallery photo may be
 * years old, so it is only kept within the dates the database takes.
 */
export const addPhotoBody = photoInput.extend({
  childId: z.uuid(),
  takenOn: z.iso.date().refine((day) => day >= '0001-01-01', {
    error: 'Day out of the supported range',
  }),
});

export type AddPhotoInput = z.infer<typeof addPhotoBody>;

export const photosQuery = z.object({ childId: z.uuid() });

export const photoParams = z.object({ id: z.uuid() });

/**
 * A photo of the gallery: its file name and type, its day, and, when it is a
 * journal entry's photo, that entry and its emotion's code.
 */
export const photoResponse = z.object({
  id: z.uuid(),
  childId: z.uuid(),
  fileName: z.string(),
  mimeType: photoMimeType,
  takenOn: z.iso.date(),
  journalEntryId: z.uuid().nullable(),
  emotionCode: z.string().nullable(),
});

export type PhotoResponse = z.infer<typeof photoResponse>;
