/**
 * The photo files the device keeps for a child (ADR-0004: they never leave
 * the device), stored under `photos/<childId>/`. Erasing a child's photos
 * removes that folder: no need to ask the API which files it held.
 */
export interface ChildPhotoFiles {
  /** Resolves when nothing is left of the child's photos on the device. */
  eraseAll(childId: string): Promise<void>;
}
