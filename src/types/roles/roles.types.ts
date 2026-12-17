/**
 * JWT role vocabulary and authorization matrix data structures.
 *
 * These values originate from the Identity Server access token. They do not
 * represent TenantRole values managed by `/api/roles`; keeping the type
 * separate prevents UI code from accidentally granting route access based on a
 * business role.
 */

import type { ACCESS_RESOURCES, JWT_ROLES } from "@/constants/roles";

export type JwtRole = (typeof JWT_ROLES)[number];

export type AccessResource = (typeof ACCESS_RESOURCES)[number];

export interface RoleMatrixRule {
  readonly resources: readonly AccessResource[];
  readonly actions: readonly string[];
  readonly roles: readonly JwtRole[];
}
