import {
  ChallengeError,
  type ChallengeErrorCode,
} from '@/modules/challenges/domain/errors/challenge-error';
import { ApiError } from '@/shared/infrastructure/http/api-error';

/** The API's challenge and badge codes the screens have display copy for. */
const CHALLENGE_ERROR_CODES: ReadonlySet<string> = new Set<ChallengeErrorCode>([
  'CHALLENGE_ALREADY_CHOSEN',
  'INVALID_CHALLENGE_TRANSITION',
  'DATE_OUT_OF_RANGE',
  'CHILD_NOT_FOUND',
  'CHILD_CHALLENGE_NOT_FOUND',
  'VALIDATION_FAILED',
]);

/**
 * A challenge code from the API becomes a `ChallengeError`; anything else
 * (no network, timeout, expired session…) is returned as is and reaches the
 * screens' fallback copy.
 */
export function challengeErrorOf(error: unknown): unknown {
  if (error instanceof ApiError && CHALLENGE_ERROR_CODES.has(error.code)) {
    return new ChallengeError(error.code as ChallengeErrorCode, error.message);
  }
  return error;
}
