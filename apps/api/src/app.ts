import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';

import {
  authModule,
  createAuth,
  createChildExportService,
  createChildService,
} from '#/modules/auth/index.js';
import {
  challengesModule,
  createBadgeService,
  createChildChallengeService,
} from '#/modules/challenges/index.js';
import { createJournalEntryService, journalModule } from '#/modules/journal/index.js';
import { lettersModule } from '#/modules/letters/index.js';
import { createPhotoService, memoriesModule } from '#/modules/memories/index.js';
import type { Db } from '#/shared/db/client.js';
import { registerErrorHandler } from '#/shared/errors/error-handler.js';
import { registerHealthRoute } from '#/shared/health/health-route.js';

export interface AppDependencies {
  readonly db: Db;
  readonly auth: {
    readonly secret: string;
    /** Public origin of the application, without a path. */
    readonly baseUrl: string;
  };
  /** Pino configuration; enabled by default, turned off by the tests. */
  readonly logger?: FastifyServerOptions['logger'];
}

/**
 * Builds the Fastify instance and registers each module as an encapsulated
 * plugin (ADR-0001, ADR-0006). Kept apart from `server.ts` so it can be
 * driven by `fastify.inject()` without opening a port (ADR-0007): the
 * database connection is received as a parameter, never created here.
 */
export function buildApp({
  db,
  auth: authConfig,
  logger = true,
}: AppDependencies): FastifyInstance {
  const app = Fastify({ logger });

  // Input validation and output serialization through Zod schemas.
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  // Business routes answer their errors as `{ code, message }`.
  registerErrorHandler(app);

  registerHealthRoute(app, db);

  const auth = createAuth({ db, ...authConfig, logger: app.log });

  // The modules check that a child belongs to the parent through the auth
  // module's service, never its repository (ADR-0006).
  const children = createChildService(db);
  // One badge service, owned by the challenges module: the journal calls it
  // after an entry, never the other way around.
  const badges = createBadgeService(db, { children });
  // One photo service, owned by the memories module: the journal attaches the
  // evening's photo through it, the gallery lists, adds and removes photos.
  const photos = createPhotoService(db, { children });
  const entries = createJournalEntryService(db, { children, badges, photos });
  const challenges = createChildChallengeService(db, { children, badges });
  // The child data export reads each piece through the service that owns it.
  const childExport = createChildExportService({
    children,
    entries,
    photos,
    challenges,
    badges,
  });

  // No prefix: the module mounts BetterAuth under `/auth` and the child
  // profiles under `/children`.
  app.register(authModule, { db, auth, baseUrl: authConfig.baseUrl, childExport });
  app.register(journalModule, { prefix: '/journal', db, auth, entries });
  app.register(challengesModule, { prefix: '/challenges', auth, challenges, badges });
  app.register(memoriesModule, { prefix: '/memories', auth, photos });
  app.register(lettersModule, { prefix: '/letters' });

  return app;
}
