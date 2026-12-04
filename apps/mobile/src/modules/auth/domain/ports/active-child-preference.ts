/**
 * The device remembers which child was active, so the app reopens on them.
 * Only the child's id is kept. No method rejects: a storage the device
 * refuses (private browsing, full quota) behaves as no stored preference.
 */
export interface ActiveChildPreference {
  load(): Promise<string | null>;
  save(childId: string): Promise<void>;
  clear(): Promise<void>;
}
