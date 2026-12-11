import type { ExportFile } from '@/modules/auth/domain/entities/child-data-export';
import { AuthError } from '@/modules/auth/domain/errors/auth-error';
import type { ExportFileSaver } from '@/modules/auth/domain/ports/export-file-saver';

/**
 * Native: not supported yet. Handing a file over needs the share sheet
 * (`expo-sharing`), left for when the native app ships (ADR-0010).
 */
export class DeviceExportFileSaver implements ExportFileSaver {
  async save(_file: ExportFile): Promise<void> {
    throw new AuthError('EXPORT_UNSUPPORTED', 'Exporting a file is not supported on native yet');
  }
}
