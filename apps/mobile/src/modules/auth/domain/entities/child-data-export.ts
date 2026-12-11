/**
 * Everything the backend keeps about one child (GDPR art. 15 and 20), as it
 * hands it over: the app doesn't read the document, it gives it to the parent
 * as a file. Photo files stay on the device (ADR-0004); the document lists
 * them by name and day.
 */
export interface ChildDataExport {
  /** When the backend put the document together; it dates the file. */
  readonly exportedAt: Date;
  readonly document: unknown;
}

/** A file the device hands to the parent. */
export interface ExportFile {
  readonly name: string;
  readonly mimeType: string;
  readonly contents: string;
}

export const EXPORT_MIME_TYPE = 'application/json';

/**
 * The file's name, from the first name and the local day of the export:
 * `Léa` on 11 December 2026 → `pousse-lea-2026-12-11.json`. Accents are
 * dropped and anything but a letter or a digit becomes a dash, so the name
 * is safe on every file system.
 */
export function exportFileName(firstName: string, exportedAt: Date): string {
  const slug = firstName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const day = [
    exportedAt.getFullYear(),
    String(exportedAt.getMonth() + 1).padStart(2, '0'),
    String(exportedAt.getDate()).padStart(2, '0'),
  ].join('-');
  return `pousse-${slug || 'enfant'}-${day}.json`;
}
