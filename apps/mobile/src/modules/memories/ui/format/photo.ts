import { colors } from '@/shared/ui/theme';

/** « 1 photo gardée », « 4 photos gardées ». */
export function photoCountLabel(count: number): string {
  const plural = count > 1 ? 's' : '';
  return `${count} photo${plural} gardée${plural}`;
}

/** The tile behind a photo: peach for a proud evening, sage for the others and photos without an entry. */
export function photoTileColor(emotionCode: string | null): string {
  return emotionCode === 'proud' ? colors.peach : colors.sage;
}

/** The photo's day (YYYY-MM-DD) as a local date, for the date formatters. */
export function photoDayOf(takenOn: string): Date {
  const [year = 0, month = 1, day = 1] = takenOn.split('-').map(Number);
  return new Date(year, month - 1, day);
}
