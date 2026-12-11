import type { ExportFile } from '../entities/child-data-export';

/**
 * Hands a file to the parent: a download on the web. Native is not supported
 * yet (it needs `expo-sharing`): its adapter rejects with
 * `EXPORT_UNSUPPORTED`.
 */
export interface ExportFileSaver {
  save(file: ExportFile): Promise<void>;
}
