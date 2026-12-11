import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

import { childExportResponse } from '#/modules/auth/child-export-schemas.js';
import type { ChildExportService } from '#/modules/auth/child-export-service.js';
import { childParams } from '#/modules/auth/child-schemas.js';
import { parentIdOf } from '#/modules/auth/parent-session.js';
import { errorResponse } from '#/shared/errors/error-handler.js';

/**
 * `GET /children/:id/export`: everything kept about the child, for the
 * parent to download. Reserved to the signed-in parent like the other child
 * routes; another parent's child answers 404 `CHILD_NOT_FOUND`.
 */
export function registerChildExportRoute(
  app: FastifyInstance,
  childExport: ChildExportService,
): void {
  app.withTypeProvider<ZodTypeProvider>().get(
    '/:id/export',
    {
      schema: {
        params: childParams,
        response: {
          200: childExportResponse,
          400: errorResponse,
          401: errorResponse,
          404: errorResponse,
        },
      },
    },
    async (request) => childExport.export(parentIdOf(request), request.params.id),
  );
}
