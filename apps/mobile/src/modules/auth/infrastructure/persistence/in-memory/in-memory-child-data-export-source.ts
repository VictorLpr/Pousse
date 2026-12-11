import type { ChildDataExport } from '@/modules/auth/domain/entities/child-data-export';
import type { ChildDataExportSource } from '@/modules/auth/domain/ports/child-data-export-source';
import type { ChildRepository } from '@/modules/auth/domain/ports/child-repository';
import type { ConsentRepository } from '@/modules/auth/domain/ports/consent-repository';
import type { Clock } from '@/shared/infrastructure/time/clock';

/** What the fake backend keeps of a child in the other modules, as plain rows. */
export interface ChildDataRows {
  readonly journalEntries: readonly {
    readonly id: string;
    readonly date: string;
    readonly emotionCode: string;
    readonly text: string;
    readonly createdAt: Date;
    readonly photo: { readonly fileName: string } | null;
  }[];
  readonly photos: readonly {
    readonly fileName: string;
    readonly mimeType: string;
    readonly takenOn: string;
    readonly journalEntryId: string | null;
  }[];
  readonly challenges: readonly {
    readonly weekStart: string;
    readonly status: string;
    readonly chosenAt: Date | null;
    readonly completedAt: Date | null;
    readonly challenge: { readonly title: string; readonly category: string };
  }[];
  readonly badges: readonly {
    readonly code: string;
    readonly label: string;
    readonly description: string | null;
    readonly awardedAt: Date | null;
  }[];
}

/**
 * Fake `GET /children/:id/export`: the same document as the API, put
 * together from the fake backend's stores. Like the API's export service,
 * it reads the other modules' data through what `container.ts` hands it,
 * never their entities.
 */
export class InMemoryChildDataExportSource implements ChildDataExportSource {
  constructor(
    private readonly children: ChildRepository,
    private readonly consents: ConsentRepository,
    private readonly rowsOf: (childId: string) => Promise<ChildDataRows>,
    private readonly clock: Clock,
  ) {}

  async fetch(childId: string): Promise<ChildDataExport> {
    const child = await this.children.findById(childId);
    if (!child) {
      throw new Error(`Child not found: ${childId}`);
    }
    const consent = await this.consents.findByChildId(childId);
    const rows = await this.rowsOf(childId);
    const entryDates = new Map(rows.journalEntries.map((entry) => [entry.id, entry.date]));
    const exportedAt = this.clock.now();
    return {
      exportedAt,
      document: {
        exportedAt: exportedAt.toISOString(),
        child: {
          firstName: child.firstName,
          birthDate: child.birthDate,
          avatar: child.avatar,
          reminderTime: child.reminder.time,
          reminderEnabled: child.reminder.enabled,
        },
        consent: consent
          ? { givenAt: consent.givenAt.toISOString(), policyVersion: consent.policyVersion }
          : null,
        journalEntries: rows.journalEntries.map((entry) => ({
          date: entry.date,
          emotionCode: entry.emotionCode,
          text: entry.text,
          createdAt: entry.createdAt.toISOString(),
          photoFileName: entry.photo?.fileName ?? null,
        })),
        photos: rows.photos.map((photo) => ({
          fileName: photo.fileName,
          mimeType: photo.mimeType,
          takenOn: photo.takenOn,
          journalEntryDate: photo.journalEntryId
            ? (entryDates.get(photo.journalEntryId) ?? null)
            : null,
        })),
        challenges: rows.challenges.map((entry) => ({
          weekStart: entry.weekStart,
          title: entry.challenge.title,
          category: entry.challenge.category,
          status: entry.status,
          chosenAt: entry.chosenAt?.toISOString() ?? null,
          completedAt: entry.completedAt?.toISOString() ?? null,
        })),
        badges: rows.badges.flatMap(({ code, label, description, awardedAt }) =>
          awardedAt ? [{ code, label, description, awardedAt: awardedAt.toISOString() }] : [],
        ),
      },
    };
  }
}
