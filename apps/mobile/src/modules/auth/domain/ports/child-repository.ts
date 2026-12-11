import type { Child, ChildProfileChanges, NewChild } from '../entities/child';
import type { ConsentGrant } from '../entities/consent';

export interface ChildRepository {
  findByParentId(parentId: string): Promise<Child[]>;
  findById(id: string): Promise<Child | null>;
  /** The consent is recorded with the profile, in the same call. */
  create(child: NewChild, consent: ConsentGrant): Promise<Child>;
  /** Returns the profile as the backend reads it back, age range recomputed. */
  update(id: string, changes: ChildProfileChanges): Promise<Child>;
  save(child: Child): Promise<void>;
  /** The backend deletes everything attached to the child along with it. */
  delete(id: string): Promise<void>;
}
