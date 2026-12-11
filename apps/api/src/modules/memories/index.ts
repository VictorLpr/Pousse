import type { FastifyInstance } from 'fastify';

import { requireParent, type Auth } from '#/modules/auth/index.js';
import { registerPhotoRoutes } from '#/modules/memories/photo-routes.js';
import type { PhotoService } from '#/modules/memories/photo-service.js';

// The journal attaches the evening's photo to its entry through this service,
// and validates the photo it receives with the same schema (ADR-0006).
export {
  createPhotoService,
  type EntryOfPhoto,
  type PhotoService,
} from '#/modules/memories/photo-service.js';
export { photoInput, photoMimeType, type PhotoInput } from '#/modules/memories/photo-schemas.js';

export interface MemoriesModuleOptions {
  readonly auth: Auth;
  /** The photo service, shared with the journal, which attaches an entry's photo. */
  readonly photos: PhotoService;
}

/**
 * Memories module: the gallery of a child's photos, each one possibly a
 * journal entry's photo. The pictures themselves never go through the server
 * (ADR-0004): this module only keeps their file name, type and day. Every
 * route is reserved to the signed-in parent.
 */
export async function memoriesModule(
  app: FastifyInstance,
  { auth, photos }: MemoriesModuleOptions,
): Promise<void> {
  await app.register(async (scope) => {
    scope.decorateRequest('parentId', undefined);
    scope.addHook('onRequest', requireParent(auth));
    registerPhotoRoutes(scope, photos);
  });
}
