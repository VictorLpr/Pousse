import type { Child } from '@/modules/auth/domain/entities/child';
import { EXPORT_MIME_TYPE, exportFileName } from '@/modules/auth/domain/entities/child-data-export';
import type { ChildDataExportSource } from '@/modules/auth/domain/ports/child-data-export-source';
import type { ExportFileSaver } from '@/modules/auth/domain/ports/export-file-saver';

/**
 * Gives the parent everything kept about their child (GDPR art. 15 and 20):
 * the backend's document, indented to be read, saved as
 * `pousse-<first name>-<day>.json`. Resolves with the file's name.
 */
export class ExportChildData {
  constructor(
    private readonly source: ChildDataExportSource,
    private readonly saver: ExportFileSaver,
  ) {}

  async execute(child: Pick<Child, 'id' | 'firstName'>): Promise<string> {
    const { exportedAt, document } = await this.source.fetch(child.id);
    const name = exportFileName(child.firstName, exportedAt);
    await this.saver.save({
      name,
      mimeType: EXPORT_MIME_TYPE,
      contents: `${JSON.stringify(document, null, 2)}\n`,
    });
    return name;
  }
}
