import { DAYS_PER_WEEK } from '@/modules/journal/domain/entities/journal-week';
import { dateOfDay, formatDayMonth } from '@/shared/ui/format/date';

/** « Cette semaine », or « Semaine du 30 novembre » for an earlier week. */
export function weekHeading(weekStart: string, isCurrent: boolean): string {
  return isCurrent ? 'Cette semaine' : `Semaine du ${formatDayMonth(dateOfDay(weekStart))}`;
}

/** « 0 soir sur 7 », « 1 soir sur 7 », « 4 soirs sur 7 ». */
export function eveningCountLabel(count: number): string {
  return `${count} soir${count > 1 ? 's' : ''} sur ${DAYS_PER_WEEK}`;
}

/** What an empty week says: an invitation this week, a gentle note for an earlier one. */
export function emptyWeekMessage(isCurrent: boolean): string {
  return isCurrent
    ? "Pas encore de souvenir cette semaine. Le rituel du soir t'attend !"
    : 'Aucun souvenir cette semaine-là. On se retrouve ce soir pour en garder un !';
}
