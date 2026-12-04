import type { AgeRange, Child, ChildAvatar } from '@/modules/auth/domain/entities/child';

const AGE_RANGE_LABELS: Record<AgeRange, string> = {
  '4-7': '4–7',
  '8-12': '8–12',
};

/** E.g. "8–12 ans". */
export function ageRangeWithYears(ageRange: AgeRange): string {
  return `${AGE_RANGE_LABELS[ageRange]} ans`;
}

/**
 * `YYYY-MM-DD` from the day, month and year typed in the form, e.g. "7",
 * "3", "2018" → "2018-03-07". No check here: the backend rejects a day that
 * does not exist.
 */
export function birthDateFromParts(day: string, month: string, year: string): string {
  return `${year.trim()}-${month.trim().padStart(2, '0')}-${day.trim().padStart(2, '0')}`;
}

/** The day, month and year a form shows for a `YYYY-MM-DD` birth date, e.g. "07", "03", "2018". */
export function birthDateParts(birthDate: string): { day: string; month: string; year: string } {
  const [year = '', month = '', day = ''] = birthDate.split('-');
  return { day, month, year };
}

const AVATAR_LABELS: Record<ChildAvatar, string> = {
  cat: 'Chat',
  dog: 'Chien',
  rabbit: 'Lapin',
  bird: 'Oiseau',
  fish: 'Poisson',
  turtle: 'Tortue',
};

/** E.g. "Chat". */
export function avatarLabel(avatar: ChildAvatar): string {
  return AVATAR_LABELS[avatar];
}

/** E.g. "Avatar de Léa : chat", or "Avatar : chat" while the first name is blank. */
export function avatarAccessibilityLabel(firstName: string, avatar: ChildAvatar): string {
  const name = firstName.trim();
  const owner = name ? `Avatar de ${name}` : 'Avatar';
  return `${owner} : ${avatarLabel(avatar).toLowerCase()}`;
}

export function childInitial(firstName: string): string {
  return firstName.trim().charAt(0).toUpperCase() || '?';
}

/** E.g. "Tous les soirs · 20:00". */
export function reminderLabel(child: Child): string {
  return `Tous les soirs · ${child.reminder.time}`;
}
