import { describe, expect, it } from "vitest";
import type { AdminRole, AuthenticatedAdmin } from "@accede/shared";
import {
  ADMIN_PERMISSIONS,
  ROLE_PERMISSIONS,
  permissionsForRole,
  roleHasPermission,
} from "./admin-permissions";
import { adminHasPermission, assertAdminPermission } from "./admin-rbac";

function admin(role: AdminRole): AuthenticatedAdmin {
  return { id: `admin-${role}`, email: `${role}@x.io`, role, mfaEnabled: false };
}

describe("admin RBAC permission map", () => {
  it("superadmin holds every declared permission", () => {
    const all = Object.values(ADMIN_PERMISSIONS);
    for (const permission of all) {
      expect(roleHasPermission("superadmin", permission)).toBe(true);
    }
  });

  it("readonly can only read, never mutate", () => {
    expect(roleHasPermission("readonly", ADMIN_PERMISSIONS.DRAWS_READ)).toBe(
      true,
    );
    expect(roleHasPermission("readonly", ADMIN_PERMISSIONS.DRAWS_WRITE)).toBe(
      false,
    );
    expect(
      roleHasPermission("readonly", ADMIN_PERMISSIONS.DRAWS_LIFECYCLE),
    ).toBe(false);
    expect(
      roleHasPermission("readonly", ADMIN_PERMISSIONS.SPONSOR_CAMPAIGNS_WRITE),
    ).toBe(false);
    expect(
      roleHasPermission(
        "readonly",
        ADMIN_PERMISSIONS.SPONSOR_CAMPAIGNS_PREPAYMENT,
      ),
    ).toBe(false);
    expect(roleHasPermission("readonly", ADMIN_PERMISSIONS.PAYOUTS_WRITE)).toBe(
      false,
    );
  });

  it("ops is allowed on operational actions", () => {
    expect(roleHasPermission("ops", ADMIN_PERMISSIONS.DRAWS_LIFECYCLE)).toBe(
      true,
    );
    expect(
      roleHasPermission("ops", ADMIN_PERMISSIONS.DRAWS_COMPUTE_WINNERS),
    ).toBe(true);
    expect(
      roleHasPermission("ops", ADMIN_PERMISSIONS.SPONSOR_CAMPAIGNS_STATUS),
    ).toBe(true);
    expect(roleHasPermission("ops", ADMIN_PERMISSIONS.WINNERS_REVIEW)).toBe(
      true,
    );
  });

  it("ops cannot touch finance-only surfaces", () => {
    expect(
      roleHasPermission("ops", ADMIN_PERMISSIONS.SPONSOR_CAMPAIGNS_PREPAYMENT),
    ).toBe(false);
    expect(roleHasPermission("ops", ADMIN_PERMISSIONS.PAYOUTS_WRITE)).toBe(
      false,
    );
    expect(
      roleHasPermission("ops", ADMIN_PERMISSIONS.JURISDICTIONS_WRITE),
    ).toBe(false);
  });

  it("finance can record prepayment and manage payouts but not draws", () => {
    expect(
      roleHasPermission(
        "finance",
        ADMIN_PERMISSIONS.SPONSOR_CAMPAIGNS_PREPAYMENT,
      ),
    ).toBe(true);
    expect(roleHasPermission("finance", ADMIN_PERMISSIONS.PAYOUTS_WRITE)).toBe(
      true,
    );
    expect(
      roleHasPermission("finance", ADMIN_PERMISSIONS.DRAWS_LIFECYCLE),
    ).toBe(false);
    expect(
      roleHasPermission("finance", ADMIN_PERMISSIONS.SPONSOR_CAMPAIGNS_WRITE),
    ).toBe(false);
    expect(roleHasPermission("finance", ADMIN_PERMISSIONS.ADMIN_WRITE)).toBe(
      false,
    );
  });

  it("only superadmin holds admin.write", () => {
    const roles: AdminRole[] = ["ops", "finance", "support", "readonly"];
    for (const role of roles) {
      expect(roleHasPermission(role, ADMIN_PERMISSIONS.ADMIN_WRITE)).toBe(false);
    }
    expect(
      roleHasPermission("superadmin", ADMIN_PERMISSIONS.ADMIN_WRITE),
    ).toBe(true);
  });
});

describe("assertAdminPermission", () => {
  it("passes for granted permission", () => {
    expect(() =>
      assertAdminPermission(admin("ops"), ADMIN_PERMISSIONS.DRAWS_LIFECYCLE),
    ).not.toThrow();
  });

  it("throws FORBIDDEN for denied permission", () => {
    expect(() =>
      assertAdminPermission(admin("readonly"), ADMIN_PERMISSIONS.DRAWS_WRITE),
    ).toThrowError(/lacks required permission/);
  });

  it("adminHasPermission mirrors the map without throwing", () => {
    expect(
      adminHasPermission(admin("finance"), ADMIN_PERMISSIONS.PAYOUTS_READ),
    ).toBe(true);
    expect(
      adminHasPermission(admin("readonly"), ADMIN_PERMISSIONS.PAYOUTS_READ),
    ).toBe(false);
  });
});

describe("permissionsForRole", () => {
  it("returns a non-empty stable set per role", () => {
    const roles: AdminRole[] = [
      "superadmin",
      "ops",
      "finance",
      "support",
      "readonly",
    ];
    for (const role of roles) {
      expect(permissionsForRole(role).length).toBeGreaterThan(0);
      expect(ROLE_PERMISSIONS[role].size).toBe(permissionsForRole(role).length);
    }
  });
});
