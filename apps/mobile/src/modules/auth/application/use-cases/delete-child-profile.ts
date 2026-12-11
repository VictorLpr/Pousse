import type { Child } from '@/modules/auth/domain/entities/child';
import type { ChildPhotoFiles } from '@/modules/auth/domain/ports/child-photo-files';
import type { ChildRepository } from '@/modules/auth/domain/ports/child-repository';

/**
 * Erases a child's profile and everything attached to it (GDPR art. 17):
 * the backend deletes the child with its consent, evenings, challenges and
 * badges; the photo files, which live on the device only, are erased here
 * once the backend has answered. Returns the child to make active next, the
 * household's first remaining one, or `null` when none is left.
 */
export class DeleteChildProfile {
  constructor(
    private readonly children: ChildRepository,
    private readonly photos: ChildPhotoFiles,
  ) {}

  async execute(parentId: string, childId: string): Promise<Child | null> {
    await this.children.delete(childId);
    await this.photos.eraseAll(childId);
    const [next = null] = await this.children.findByParentId(parentId);
    return next;
  }
}
