import type { AdminRole, AuthenticatedAdmin } from "@accede/shared";
import { forbiddenError } from "../api/errors";
import {
  type AdminPermission,
  roleHasPermission,
} from "./admin-permissions";

/**
 * Enforce that an authenticated admin holds a specific permission.
 * Deny-by-default: throws FORBIDDEN if the role does not grant the permission.
 */
export function assertAdminPermission(
  admin: AuthenticatedAdmin,
  permission: AdminPermission,
): void {
  if (!roleHasPermission(admin.role, permission)) {
    throw forbiddenError(
      `Admin role '${admin.role}' lacks required permission '${permission}'.`,
    );
  }
}

/**
 * Enforce that an authenticated admin has one of the allowed roles.
 * Used for narrow role gating where a permission is not granular enough.
 */
export function assertAdminRole(
  admin: AuthenticatedAdmin,
  roles: readonly AdminRole[],
): void {
  if (!roles.includes(admin.role)) {
    throw forbiddenError(
      `Admin role '${admin.role}' is not permitted for this action.`,
    );
  }
}

export function adminHasPermission(
  admin: AuthenticatedAdmin,
  permission: AdminPermission,
): boolean {
  return roleHasPermission(admin.role, permission);
}
