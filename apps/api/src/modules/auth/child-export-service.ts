import type { ChildExportResponse } from '#/modules/auth/child-export-schemas.js';
import type { ChildService } from '#/modules/auth/child-service.js';
import type { BadgeService, ChallengeService } from '#/modules/challenges/index.js';
import type { EntryService } from '#/modules/journal/index.js';
import type { PhotoService } from '#/modules/memories/index.js';
import { AppError } from '#/shared/errors/index.js';

/**
 * The child data export (GDPR art. 15 and 20): one document with everything
 * kept about a child. It only composes the services of the modules that own
 * each piece, never their repositories (ADR-0006); each of them checks that
 * the child belongs to the parent, the first call answering 404
 * `CHILD_NOT_FOUND` for another parent's child. The reads are separate, not
 * one snapshot: a change made during the export may show in one list only.
 */
export function createChildExportService(
  {
    children,
    entries,
    photos,
    challenges,
    badges,
  }: {
    readonly children: ChildService;
    readonly entries: EntryService;
    readonly photos: PhotoService;
    readonly challenges: ChallengeService;
    readonly badges: BadgeService;
  },
  { now = () => new Date() }: { readonly now?: () => Date } = {},
) {
  async function consentOf(parentId: string, childId: string) {
    try {
      return await children.getConsent(parentId, childId);
    } catch (error) {
      // A profile created before consent was required has none.
      if (error instanceof AppError && error.code === 'CONSENT_NOT_FOUND') return null;
      throw error;
    }
  }

  return {
    async export(parentId: string, childId: string): Promise<ChildExportResponse> {
      const child = await children.get(parentId, childId);
      const consent = await consentOf(parentId, childId);
      const childEntries = await entries.list(parentId, childId);
      const childPhotos = await photos.list(parentId, childId);
      const childChallenges = await challenges.history(parentId, childId);
      const childBadges = await badges.list(parentId, childId);

      const entryDates = new Map(childEntries.map((entry) => [entry.id, entry.date]));
      return {
        exportedAt: now().toISOString(),
        child: {
          firstName: child.firstName,
          birthDate: child.birthDate,
          avatar: child.avatar,
          reminderTime: child.reminderTime,
          reminderEnabled: child.reminderEnabled,
        },
        consent,
        journalEntries: childEntries.map((entry) => ({
          date: entry.date,
          emotionCode: entry.emotionCode,
          text: entry.text,
          createdAt: entry.createdAt,
          photoFileName: entry.photo?.fileName ?? null,
        })),
        photos: childPhotos.map((photo) => ({
          fileName: photo.fileName,
          mimeType: photo.mimeType,
          takenOn: photo.takenOn,
          journalEntryDate: photo.journalEntryId
            ? (entryDates.get(photo.journalEntryId) ?? null)
            : null,
        })),
        challenges: childChallenges.map((entry) => ({
          weekStart: entry.weekStart,
          title: entry.challenge.title,
          category: entry.challenge.category,
          status: entry.status,
          chosenAt: entry.chosenAt,
          completedAt: entry.completedAt,
        })),
        badges: childBadges.flatMap(({ code, label, description, awardedAt }) =>
          awardedAt ? [{ code, label, description, awardedAt }] : [],
        ),
      };
    },
  };
}

export type ChildExportService = ReturnType<typeof createChildExportService>;
