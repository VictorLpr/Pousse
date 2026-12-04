import type { ActiveChildPreference } from '@/modules/auth/domain/ports/active-child-preference';

const STORAGE_KEY = 'pousse.activeChildId';

/**
 * Web: the id sits in `localStorage`. It is no secret, unlike the session
 * cookie, which stays `HttpOnly` (ADR-0010). The static render has no
 * `localStorage`, and the browser may refuse it (private browsing, quota).
 */
export class DeviceActiveChildPreference implements ActiveChildPreference {
  async load(): Promise<string | null> {
    return this.attempt((storage) => storage.getItem(STORAGE_KEY), null);
  }

  async save(childId: string): Promise<void> {
    this.attempt((storage) => storage.setItem(STORAGE_KEY, childId), undefined);
  }

  async clear(): Promise<void> {
    this.attempt((storage) => storage.removeItem(STORAGE_KEY), undefined);
  }

  private attempt<T>(operation: (storage: Storage) => T, fallback: T): T {
    try {
      return typeof localStorage === 'undefined' ? fallback : operation(localStorage);
    } catch {
      return fallback;
    }
  }
}
