import type { ChildPhotoFiles } from '@/modules/auth/domain/ports/child-photo-files';

/**
 * The photos are still placeholders (`PlaceholderPhotoPicker`): no file is
 * written on the device, so there is none to erase. The real adapter, with
 * the local storage, removes the `photos/<childId>/` folder.
 */
export class PlaceholderChildPhotoFiles implements ChildPhotoFiles {
  async eraseAll(_childId: string): Promise<void> {}
}
