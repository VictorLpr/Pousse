import type { Child } from '@/modules/auth/domain/entities/child';
import type { ActiveChildPreference } from '@/modules/auth/domain/ports/active-child-preference';
import type { ChildRepository } from '@/modules/auth/domain/ports/child-repository';

/**
 * The child the device remembers, looked up among the parent's own children:
 * an id left by another household on the device is never restored. When that
 * child is gone, the household's first child takes its place; a household
 * with no child forgets the preference.
 */
export class RestoreActiveChild {
  constructor(
    private readonly children: ChildRepository,
    private readonly preference: ActiveChildPreference,
  ) {}

  async execute(parentId: string): Promise<Child | null> {
    const storedId = await this.preference.load();
    if (!storedId) {
      return null;
    }
    const household = await this.children.findByParentId(parentId);
    const child = household.find(({ id }) => id === storedId) ?? household[0] ?? null;
    if (!child) {
      await this.preference.clear();
    } else if (child.id !== storedId) {
      await this.preference.save(child.id);
    }
    return child;
  }
}
