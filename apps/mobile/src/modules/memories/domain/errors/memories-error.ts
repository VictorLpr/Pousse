/**
 * The API's gallery error codes, so the HTTP adapter can map responses onto
 * the same errors: 404 `CHILD_NOT_FOUND` (no such child in the household),
 * 400 `VALIDATION_FAILED` for a malformed request.
 */
export type MemoriesErrorCode = 'CHILD_NOT_FOUND' | 'VALIDATION_FAILED';

/** Business error the UI turns into display copy through its `code`. */
export class MemoriesError extends Error {
  constructor(
    readonly code: MemoriesErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'MemoriesError';
  }
}
