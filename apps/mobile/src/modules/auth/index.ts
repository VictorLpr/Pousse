/**
 * Public API of the auth module: what other modules are allowed to import.
 * Never import a `@/modules/auth/domain/**` or
 * `@/modules/auth/infrastructure/**` path from another module (see AGENTS.md).
 */
export { CreateChildProfile } from '@/modules/auth/application/use-cases/create-child-profile';
export { DeleteChildProfile } from '@/modules/auth/application/use-cases/delete-child-profile';
export { ExportChildData } from '@/modules/auth/application/use-cases/export-child-data';
export { GetChild } from '@/modules/auth/application/use-cases/get-child';
export { ListChildren } from '@/modules/auth/application/use-cases/list-children';
export { RegisterParent } from '@/modules/auth/application/use-cases/register-parent';
export { RestoreSession } from '@/modules/auth/application/use-cases/restore-session';
export { SetEveningReminder } from '@/modules/auth/application/use-cases/set-evening-reminder';
export { SignInParent } from '@/modules/auth/application/use-cases/sign-in-parent';
export { SignOutParent } from '@/modules/auth/application/use-cases/sign-out-parent';
export { UpdateChildProfile } from '@/modules/auth/application/use-cases/update-child-profile';
export { UpdateParentName } from '@/modules/auth/application/use-cases/update-parent-name';
export type { Child, AgeRange, ChildProfile } from '@/modules/auth/domain/entities/child';
export { PRIVACY_POLICY_VERSION } from '@/modules/auth/domain/entities/consent';
export type { Consent, ConsentGrant } from '@/modules/auth/domain/entities/consent';
export type {
  ParentNameUpdate,
  ParentProfile,
} from '@/modules/auth/domain/entities/parent-account';
