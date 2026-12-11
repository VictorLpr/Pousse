import { AuthError } from '../errors/auth-error';

/** Age range the challenges are drawn from, computed by the backend from the birth date. */
export type AgeRange = '4-7' | '8-12';

/** A profile can only be created for a child of 4 to 12 years old. */
export const MIN_CHILD_AGE = 4;
export const MAX_CHILD_AGE = 12;

/** Same bound as the API: a first name is 1 to 50 characters once trimmed. */
export const MAX_FIRST_NAME_LENGTH = 50;

/**
 * Built-in avatars a parent can pick (ADR-0004: never an uploaded picture).
 * The API stores any code; one the app doesn't know shows the initial.
 */
export const CHILD_AVATARS = ['cat', 'dog', 'rabbit', 'bird', 'fish', 'turtle'] as const;

export type ChildAvatar = (typeof CHILD_AVATARS)[number];

export interface EveningReminder {
  /** Time in "HH:mm" format. */
  readonly time: string;
  readonly enabled: boolean;
}

/**
 * A child of the signed-in parent, as the API returns it: no parent id, the
 * backend scopes every read to the session.
 */
export interface Child {
  readonly id: string;
  readonly firstName: string;
  /** Calendar date, `YYYY-MM-DD`. */
  readonly birthDate: string;
  /** Read only: the backend computes it from `birthDate` on every read. */
  readonly ageRange: AgeRange;
  /** Code of a built-in avatar, never an uploaded picture (ADR-0004). */
  readonly avatar: string | null;
  readonly reminder: EveningReminder;
}

/**
 * What creating a profile sends: the backend adds the id and the age range.
 * `parentId` is for the fake backend; the API takes the session's parent.
 */
export type NewChild = Omit<Child, 'id' | 'ageRange'> & { readonly parentId: string };

/**
 * The first name as the backend stores it: trimmed, 1 to 50 characters.
 * Checked before the call, so the screen shows why at once.
 */
export function validFirstName(firstName: string): string {
  const trimmed = firstName.trim();
  if (trimmed.length === 0) {
    throw new AuthError('FIRST_NAME_REQUIRED', 'First name is required.');
  }
  if (trimmed.length > MAX_FIRST_NAME_LENGTH) {
    throw new AuthError(
      'FIRST_NAME_TOO_LONG',
      `First name must be at most ${MAX_FIRST_NAME_LENGTH} characters.`,
    );
  }
  return trimmed;
}

/** The fields a parent edits on a profile. */
/**
 * The parent confirms a deletion by typing the child's first name: case and
 * surrounding spaces don't matter ("léa " confirms "Léa"), accents do.
 */
export function confirmsFirstName(child: Pick<Child, 'firstName'>, typed: string): boolean {
  return typed.trim().toLocaleLowerCase('fr') === child.firstName.trim().toLocaleLowerCase('fr');
}

export type ChildProfile = Pick<Child, 'firstName' | 'birthDate' | 'avatar'>;

/** What updating a profile sends: only the fields that change. */
export type ChildProfileChanges = Partial<ChildProfile>;

/**
 * The fields of `next` that differ from `current`. An unchanged birth date
 * stays out: the backend checks the age again whenever one is sent, so a
 * child past twelve can still be renamed.
 */
export function profileChanges(current: ChildProfile, next: ChildProfile): ChildProfileChanges {
  return {
    ...(next.firstName !== current.firstName && { firstName: next.firstName }),
    ...(next.birthDate !== current.birthDate && { birthDate: next.birthDate }),
    ...(next.avatar !== current.avatar && { avatar: next.avatar }),
  };
}

export function withReminderEnabled(child: Child, enabled: boolean): Child {
  return { ...child, reminder: { ...child.reminder, enabled } };
}
