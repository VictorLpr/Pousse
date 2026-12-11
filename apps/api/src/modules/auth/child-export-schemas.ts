import { z } from 'zod';

import { challengeCategory } from '#/shared/db/schema.js';

/**
 * Everything Pousse keeps about one child, as the parent downloads it
 * (GDPR art. 15 and 20): a document to read, so no technical id and no
 * parent id. Its shape is its own, not the other modules' responses glued
 * together: it stays readable when those change. The photo files never reach
 * the server (ADR-0004); the document lists them by file name and day.
 */
export const childExportResponse = z.object({
  exportedAt: z.iso.datetime(),
  child: z.object({
    firstName: z.string(),
    birthDate: z.iso.date(),
    avatar: z.string().nullable(),
    reminderTime: z.string(),
    reminderEnabled: z.boolean(),
  }),
  /** `null` for a profile created before consent was required. */
  consent: z
    .object({
      givenAt: z.iso.datetime(),
      policyVersion: z.string(),
    })
    .nullable(),
  /** Newest day first. */
  journalEntries: z.array(
    z.object({
      date: z.iso.date(),
      emotionCode: z.string(),
      text: z.string(),
      createdAt: z.iso.datetime(),
      photoFileName: z.string().nullable(),
    }),
  ),
  /** Newest day first; an entry's photo names its entry by the entry's day. */
  photos: z.array(
    z.object({
      fileName: z.string(),
      mimeType: z.string(),
      takenOn: z.iso.date(),
      journalEntryDate: z.iso.date().nullable(),
    }),
  ),
  /** Newest week first. */
  challenges: z.array(
    z.object({
      weekStart: z.iso.date(),
      title: z.string(),
      category: z.enum(challengeCategory.enumValues),
      // `abandoned` exists in the database though no route leads to it: kept
      // so that such a row can't break the export.
      status: z.enum(['proposed', 'chosen', 'completed', 'expired', 'abandoned']),
      chosenAt: z.iso.datetime().nullable(),
      completedAt: z.iso.datetime().nullable(),
    }),
  ),
  /** Only the badges the child earned, in catalog order. */
  badges: z.array(
    z.object({
      code: z.string(),
      label: z.string(),
      description: z.string().nullable(),
      awardedAt: z.iso.datetime(),
    }),
  ),
});

export type ChildExportResponse = z.infer<typeof childExportResponse>;
