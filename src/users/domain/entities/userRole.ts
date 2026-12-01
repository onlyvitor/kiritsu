import type { Models } from '../../../prisma/contract.d.js';
import { OrganizationRole, SystemRole } from './userRole.enum.js';

/** Authority ranking of each role inside its own dimension. */
export const ORGANIZATION_ROLE_RANK = {
  [OrganizationRole.MEMBER]: 0,
  [OrganizationRole.LEAD]: 1,
  [OrganizationRole.MANAGER]: 2,
} satisfies Record<OrganizationRole, number>;

export const SYSTEM_ROLE_RANK = {
  [SystemRole.USER]: 0,
  [SystemRole.ADMIN]: 1,
} satisfies Record<SystemRole, number>;

/** True when `role` holds at least as much authority as `minimum`, within the same dimension. */
export function isAtLeast(role: OrganizationRole, minimum: OrganizationRole): boolean;
export function isAtLeast(role: SystemRole, minimum: SystemRole): boolean;
export function isAtLeast(
  role: OrganizationRole | SystemRole,
  minimum: OrganizationRole | SystemRole,
): boolean {
  const ranks =
    (role as string) in ORGANIZATION_ROLE_RANK ? ORGANIZATION_ROLE_RANK : SYSTEM_ROLE_RANK;
  return ranks[role as keyof typeof ranks] >= ranks[minimum as keyof typeof ranks];
}

/** Narrows untrusted input (e.g. a request body) to an organization role. */
export function isOrganizationRole(value: unknown): value is OrganizationRole {
  return typeof value === 'string' && Object.hasOwn(ORGANIZATION_ROLE_RANK, value);
}

/** Narrows untrusted input (e.g. a request body) to a system role. */
export function isSystemRole(value: unknown): value is SystemRole {
  return typeof value === 'string' && Object.hasOwn(SYSTEM_ROLE_RANK, value);
}

/** Capabilities granted by the system role. Adjust as the app grows. */
export type Permission = 'user:create' | 'user:read' | 'user:update' | 'user:delete';

export const SYSTEM_ROLE_PERMISSIONS = {
  [SystemRole.USER]: ['user:read'],
  [SystemRole.ADMIN]: ['user:create', 'user:read', 'user:update', 'user:delete'],
} satisfies Record<SystemRole, readonly Permission[]>;

/** True when the system role grants the permission. */
export function can(role: SystemRole, permission: Permission): boolean {
  return (SYSTEM_ROLE_PERMISSIONS[role] as readonly Permission[]).includes(permission);
}

// Compile-time check: stops compiling if the hand-written enums in
// userRole.enum.ts and the enums in contract.prisma ever disagree on values.
// (The values are duplicated on purpose — the enums are the authoring surface,
// the contract is the storage truth — so this keeps the two in lockstep.)
type AssertSameValues<T, U> = [T] extends [U] ? ([U] extends [T] ? true : never) : never;
export const enumContractSync: {
  organizationRole: AssertSameValues<
    Models.public_User['organizationRole'],
    `${OrganizationRole}`
  >;
  systemRole: AssertSameValues<Models.public_User['systemRole'], `${SystemRole}`>;
} = { organizationRole: true, systemRole: true };
