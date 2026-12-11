import type { FastifyInstance } from 'fastify';

import { requireParent, type Auth, type ChildService } from '#/modules/auth/index.js';
import { registerBadgeRoutes } from '#/modules/challenges/badge-routes.js';
import type { BadgeService } from '#/modules/challenges/badge-service.js';
import { createChallengeRepository } from '#/modules/challenges/challenge-repository.js';
import { registerChallengeRoutes } from '#/modules/challenges/challenge-routes.js';
import {
  createChallengeService,
  type ChallengeService,
} from '#/modules/challenges/challenge-service.js';
import type { Db } from '#/shared/db/client.js';

// The journal awards the evening badges through this service, handing it the
// facts it needs; the badge service never calls the journal (ADR-0006).
export {
  createBadgeService,
  type BadgeService,
  type EveningFacts,
} from '#/modules/challenges/badge-service.js';
export { awardedBadges, type BadgeResponse } from '#/modules/challenges/badge-schemas.js';
// The child data export reads a child's challenges through this service.
export type { ChallengeService } from '#/modules/challenges/challenge-service.js';

/**
 * The challenge service on its own repository, built once by `app.ts`: the
 * module's routes and the child data export share it.
 */
export function createChildChallengeService(
  db: Db,
  deps: { readonly children: ChildService; readonly badges: BadgeService },
): ChallengeService {
  return createChallengeService({ challenges: createChallengeRepository(db), ...deps });
}

export interface ChallengesModuleOptions {
  readonly auth: Auth;
  /** The challenge service, shared with the child data export. */
  readonly challenges: ChallengeService;
  /** The badge service, shared with the journal, which awards the evening badges. */
  readonly badges: BadgeService;
}

/**
 * Challenges module: the weekly draw of three challenges per child, the one
 * the child takes on, its completion (ADR-0005), and the badges it consumes
 * (ADR-0006). Every route is reserved to the signed-in parent.
 */
export async function challengesModule(
  app: FastifyInstance,
  { auth, challenges, badges }: ChallengesModuleOptions,
): Promise<void> {
  await app.register(async (scope) => {
    scope.decorateRequest('parentId', undefined);
    scope.addHook('onRequest', requireParent(auth));
    registerChallengeRoutes(scope, challenges);
    registerBadgeRoutes(scope, badges);
  });
}
