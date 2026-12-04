import {
  profileChanges,
  validFirstName,
  type Child,
  type ChildProfile,
} from '@/modules/auth/domain/entities/child';
import type { ChildRepository } from '@/modules/auth/domain/ports/child-repository';

/**
 * Corrects a child's first name, birth date or avatar. Same rules as when the
 * profile was created; the backend checks the age again when the birth date
 * changes, and its answer carries the age range that goes with it.
 */
export class UpdateChildProfile {
  constructor(private readonly children: ChildRepository) {}

  async execute(current: Child, edited: ChildProfile): Promise<Child> {
    const changes = profileChanges(current, {
      ...edited,
      firstName: validFirstName(edited.firstName),
    });
    if (Object.keys(changes).length === 0) {
      return current;
    }
    return this.children.update(current.id, changes);
  }
}
