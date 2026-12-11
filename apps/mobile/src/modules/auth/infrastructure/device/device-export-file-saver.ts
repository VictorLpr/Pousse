import type { ExportFile } from '@/modules/auth/domain/entities/child-data-export';
import { AuthError } from '@/modules/auth/domain/errors/auth-error';
import type { ExportFileSaver } from '@/modules/auth/domain/ports/export-file-saver';

const REVOKE_DELAY_MS = 30_000;

/**
 * Web: the browser downloads the file through a temporary link. The static
 * render has no `document`, so there is nothing to download into.
 */
export class DeviceExportFileSaver implements ExportFileSaver {
  async save({ name, mimeType, contents }: ExportFile): Promise<void> {
    if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') {
      throw new AuthError('EXPORT_UNSUPPORTED', 'This environment cannot download a file');
    }
    const url = URL.createObjectURL(new Blob([contents], { type: mimeType }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.style.display = 'none';
    document.body.appendChild(link);
    try {
      link.click();
    } finally {
      link.remove();
      // Some browsers start the download after the click returns: the URL
      // must outlive it.
      setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
    }
  }
}
