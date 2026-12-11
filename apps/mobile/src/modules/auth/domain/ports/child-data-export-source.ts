import type { ChildDataExport } from '../entities/child-data-export';

/** Where the export of a child's data comes from: the backend puts it together. */
export interface ChildDataExportSource {
  fetch(childId: string): Promise<ChildDataExport>;
}
