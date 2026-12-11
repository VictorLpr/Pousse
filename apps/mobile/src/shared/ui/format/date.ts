import { capitalize } from '@/shared/ui/format/text';

const FULL_DATE_FORMAT = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

const SHORT_DATE_FORMAT = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
});

const DAY_MONTH_FORMAT = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
});

const MONTH_FORMAT = new Intl.DateTimeFormat('fr-FR', { month: 'long' });

/** A calendar day (YYYY-MM-DD) as a local date, for the formatters below. */
export function dateOfDay(day: string): Date {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
}

/** E.g. "Mardi 8 juillet". */
export function formatFullDate(date: Date): string {
  return capitalize(FULL_DATE_FORMAT.format(date));
}

/** E.g. "8 juil.". */
export function formatShortDate(date: Date): string {
  return SHORT_DATE_FORMAT.format(date);
}

/** E.g. "8 juillet". */
export function formatDayMonth(date: Date): string {
  return DAY_MONTH_FORMAT.format(date);
}

/** E.g. "Juillet". */
export function formatMonth(date: Date): string {
  return capitalize(MONTH_FORMAT.format(date));
}
