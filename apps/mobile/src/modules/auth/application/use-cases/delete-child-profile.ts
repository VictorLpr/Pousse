import type { Child } from '@/modules/auth/domain/entities/child';
import type { ChildPhotoFiles } from '@/modules/auth/domain/ports/child-photo-files';
import type { ChildRepository } from '@/modules/auth/domain/ports/child-repository';

/**
 * Erases a child's profile and everything attached to it (GDPR art. 17):
 * the backend deletes the child with its consent, evenings, challenges and
 * badges; the photo files, which live on the device only, are erased here
 * once the backend has answered. Returns the child to make active next, the
 * household's first remaining one, or `null` when none is left.
 *
 * Only the backend's deletion can fail the use case: once it answered, the
 * child is gone, and a retry would only meet an unknown child. A photo the
 * device could not erase, or a household it could not list, doesn't undo it.
 */
export class DeleteChildProfile {
  constructor(
    private readonly children: ChildRepository,
    private readonly photos: ChildPhotoFiles,
  ) {}

  async execute(parentId: string, childId: string): Promise<Child | null> {
    await this.children.delete(childId);
    await this.photos.eraseAll(childId).catch(() => undefined);
    // No household to read: the household screen lists it again.
    const household = await this.children.findByParentId(parentId).catch(() => []);
    return household[0] ?? null;
  }
}
