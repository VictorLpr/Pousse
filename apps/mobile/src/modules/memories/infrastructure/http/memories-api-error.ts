import {
  MemoriesError,
  type MemoriesErrorCode,
} from '@/modules/memories/domain/errors/memories-error';
import { ApiError } from '@/shared/infrastructure/http/api-error';

/** The API's gallery codes the app knows. */
const MEMORIES_ERROR_CODES: ReadonlySet<string> = new Set<MemoriesErrorCode>([
  'CHILD_NOT_FOUND',
  'VALIDATION_FAILED',
]);

/**
 * A gallery code from the API becomes a `MemoriesError`; anything else (no
 * network, timeout, expired session…) is returned as is and reaches the
 * screens' fallback copy.
 */
export function memoriesErrorOf(error: unknown): unknown {
  if (error instanceof ApiError && MEMORIES_ERROR_CODES.has(error.code)) {
    return new MemoriesError(error.code as MemoriesErrorCode, error.message);
  }
  return error;
}
