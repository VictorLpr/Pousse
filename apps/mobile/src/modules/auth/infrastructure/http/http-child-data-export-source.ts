import type { ChildDataExport } from '@/modules/auth/domain/entities/child-data-export';
import type { ChildDataExportSource } from '@/modules/auth/domain/ports/child-data-export-source';
import { toChildError } from '@/modules/auth/infrastructure/http/child-api-error';
import type { HttpClient } from '@/shared/infrastructure/http/http-client';

/** `GET /children/:id/export`: the document is handed over as the API wrote it. */
export class HttpChildDataExportSource implements ChildDataExportSource {
  constructor(private readonly http: HttpClient) {}

  async fetch(childId: string): Promise<ChildDataExport> {
    let document: { exportedAt: string };
    try {
      document = await this.http.get<{ exportedAt: string }>(
        `/children/${encodeURIComponent(childId)}/export`,
      );
    } catch (error) {
      throw toChildError(error);
    }
    return { exportedAt: new Date(document.exportedAt), document };
  }
}
