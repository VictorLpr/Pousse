import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { parentIdOf } from '#/modules/auth/index.js';
import {
  addPhotoBody,
  photoParams,
  photoResponse,
  photosQuery,
} from '#/modules/memories/photo-schemas.js';
import type { PhotoService } from '#/modules/memories/photo-service.js';
import { errorResponse } from '#/shared/errors/error-handler.js';

/**
 * Gallery photo routes, every one reserved to the signed-in parent: the
 * calling plugin registers the `requireParent` hook. A child of another
 * parent answers 404 `CHILD_NOT_FOUND`, a photo of another parent 404
 * `PHOTO_NOT_FOUND`.
 */
export function registerPhotoRoutes(app: FastifyInstance, photos: PhotoService): void {
  const routes = app.withTypeProvider<ZodTypeProvider>();

  routes.get(
    '/photos',
    {
      schema: {
        querystring: photosQuery,
        response: {
          200: z.array(photoResponse),
          400: errorResponse,
          401: errorResponse,
          404: errorResponse,
        },
      },
    },
    async (request) => photos.list(parentIdOf(request), request.query.childId),
  );

  routes.post(
    '/photos',
    {
      schema: {
        body: addPhotoBody,
        response: {
          201: photoResponse,
          400: errorResponse,
          401: errorResponse,
          404: errorResponse,
        },
      },
    },
    async (request, reply) =>
      reply.code(201).send(await photos.add(parentIdOf(request), request.body)),
  );

  routes.delete(
    '/photos/:id',
    {
      schema: {
        params: photoParams,
        response: {
          204: z.null(),
          400: errorResponse,
          401: errorResponse,
          404: errorResponse,
        },
      },
    },
    async (request, reply) => {
      await photos.remove(parentIdOf(request), request.params.id);
      return reply.code(204).send(null);
    },
  );
}
