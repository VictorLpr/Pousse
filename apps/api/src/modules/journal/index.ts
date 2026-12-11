import type { FastifyInstance } from 'fastify';

import { requireParent, type Auth, type ChildService } from '#/modules/auth/index.js';
import type { BadgeService } from '#/modules/challenges/index.js';
import { createEmotionRepository } from '#/modules/journal/emotion-repository.js';
import { registerEmotionRoutes } from '#/modules/journal/emotion-routes.js';
import { createEmotionService } from '#/modules/journal/emotion-service.js';
import { createEntryRepository } from '#/modules/journal/entry-repository.js';
import { registerEntryRoutes } from '#/modules/journal/entry-routes.js';
import { createEntryService, type EntryService } from '#/modules/journal/entry-service.js';
import type { PhotoService } from '#/modules/memories/index.js';
import type { Db } from '#/shared/db/client.js';

// The child data export reads a child's entries through this service.
export type { EntryService } from '#/modules/journal/entry-service.js';

/**
 * The journal entry service on its own repositories, built once by `app.ts`:
 * the module's routes and the child data export share it.
 */
export function createJournalEntryService(
  db: Db,
  deps: {
    /** The auth module's service, to check that a child belongs to the parent. */
    readonly children: ChildService;
    /** The challenges module's badge service, to award the evening badges after an entry. */
    readonly badges: BadgeService;
    /** The memories module's photo service, to attach the evening's photo to its entry. */
    readonly photos: PhotoService;
  },
): EntryService {
  return createEntryService({
    entries: createEntryRepository(db),
    emotions: createEmotionRepository(db),
    ...deps,
  });
}

export interface JournalModuleOptions {
  readonly db: Db;
  readonly auth: Auth;
  /** The entry service, shared with the child data export. */
  readonly entries: EntryService;
}

/**
 * Journal module: evening ritual, journal entries (business rules detailed
 * in ADR-0005: one memory per day per child, twenty-four-hour edit window),
 * the streak of evenings counted from them, and the emotion catalog it
 * consumes (ADR-0006).
 *
 * The emotion catalog is public; entries and streak are reserved to the
 * signed-in parent.
 */
export async function journalModule(
  app: FastifyInstance,
  { db, auth, entries }: JournalModuleOptions,
): Promise<void> {
  registerEmotionRoutes(app, createEmotionService(createEmotionRepository(db)));

  await app.register(async (scope) => {
    scope.decorateRequest('parentId', undefined);
    scope.addHook('onRequest', requireParent(auth));
    registerEntryRoutes(scope, entries);
  });
}
