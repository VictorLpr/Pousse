import type { ActiveChildPreference } from '@/modules/auth/domain/ports/active-child-preference';

/** On sign-out: the next parent on a shared device starts from their own list. */
export class ForgetActiveChild {
  constructor(private readonly preference: ActiveChildPreference) {}

  async execute(): Promise<void> {
    await this.preference.clear();
  }
}
