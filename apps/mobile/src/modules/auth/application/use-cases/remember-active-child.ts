import type { ActiveChildPreference } from '@/modules/auth/domain/ports/active-child-preference';

export class RememberActiveChild {
  constructor(private readonly preference: ActiveChildPreference) {}

  async execute(childId: string): Promise<void> {
    await this.preference.save(childId);
  }
}
