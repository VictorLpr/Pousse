import * as SecureStore from 'expo-secure-store';

import type { ActiveChildPreference } from '@/modules/auth/domain/ports/active-child-preference';

const STORAGE_KEY = 'pousse.activeChildId';

/** Native: the id sits in the system keychain, next to the session cookie (ADR-0003). */
export class DeviceActiveChildPreference implements ActiveChildPreference {
  async load(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(STORAGE_KEY);
    } catch {
      return null;
    }
  }

  async save(childId: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(STORAGE_KEY, childId);
    } catch {
      // The app still works; it reopens on the household list.
    }
  }

  async clear(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(STORAGE_KEY);
    } catch {
      // Nothing to forget: the keychain refused the stored value too.
    }
  }
}
