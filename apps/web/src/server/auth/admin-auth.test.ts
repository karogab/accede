import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";
import { ERROR_CODES } from "@accede/shared";
import { ADMIN_PERMISSIONS } from "./admin-permissions";

const ADMIN_KEY = "test-admin-api-key-minimum-32-characters-long";

vi.mock("../db/prisma", () => ({
  prisma: {
    adminUser: {
      findUnique: vi.fn(),
      update: vi.fn().mockResolvedValue({}),
    },
  },
}));

vi.mock("../config/env", () => ({
  isAdminAuthConfigured: vi.fn(() => true),
  isDevelopment: vi.fn(() => false),
  getEnv: vi.fn(() => ({ ADMIN_API_KEY: ADMIN_KEY })),
}));

import { prisma } from "../db/prisma";
import { isAdminAuthConfigured } from "../config/env";
import { requireAdmin, requireAdminPermission } from "./admin-auth";

function req(headers: Record<string, string>): NextRequest {
  return { headers: new Headers(headers) } as unknown as NextRequest;
}

function activeAdmin(role: string) {
  return {
    id: `admin-${role}`,
    email: `${role}@accede.io`,
    role,
    status: "active",
    mfaEnabled: false,
  };
}

describe("requireAdmin", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(isAdminAuthConfigured).mockReturnValue(true);
    vi.mocked(prisma.adminUser.update).mockResolvedValue({} as never);
  });

  it("rejects requests with no admin api key", async () => {
    await expect(requireAdmin(req({}))).rejects.toMatchObject({
      code: ERROR_CODES.UNAUTHORIZED,
    });
  });

  it("rejects an invalid admin api key", async () => {
    await expect(
      requireAdmin(req({ "x-admin-api-key": "wrong", "x-admin-email": "a@b.io" })),
    ).rejects.toMatchObject({ code: ERROR_CODES.UNAUTHORIZED });
  });

  it("rejects when admin email header is missing", async () => {
    await expect(
      requireAdmin(req({ "x-admin-api-key": ADMIN_KEY })),
    ).rejects.toMatchObject({ code: ERROR_CODES.UNAUTHORIZED });
  });

  it("rejects when admin user does not exist", async () => {
    vi.mocked(prisma.adminUser.findUnique).mockResolvedValue(null);
    await expect(
      requireAdmin(
        req({ "x-admin-api-key": ADMIN_KEY, "x-admin-email": "ghost@accede.io" }),
      ),
    ).rejects.toMatchObject({ code: ERROR_CODES.FORBIDDEN });
  });

  it("rejects a suspended admin user", async () => {
    vi.mocked(prisma.adminUser.findUnique).mockResolvedValue({
      ...activeAdmin("ops"),
      status: "suspended",
    } as never);
    await expect(
      requireAdmin(
        req({ "x-admin-api-key": ADMIN_KEY, "x-admin-email": "ops@accede.io" }),
      ),
    ).rejects.toMatchObject({ code: ERROR_CODES.FORBIDDEN });
  });

  it("resolves an active admin user", async () => {
    vi.mocked(prisma.adminUser.findUnique).mockResolvedValue(
      activeAdmin("ops") as never,
    );
    const admin = await requireAdmin(
      req({ "x-admin-api-key": ADMIN_KEY, "x-admin-email": "ops@accede.io" }),
    );
    expect(admin.role).toBe("ops");
  });
});

describe("requireAdminPermission enforces RBAC", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(isAdminAuthConfigured).mockReturnValue(true);
    vi.mocked(prisma.adminUser.update).mockResolvedValue({} as never);
  });

  it("readonly cannot mutate draws", async () => {
    vi.mocked(prisma.adminUser.findUnique).mockResolvedValue(
      activeAdmin("readonly") as never,
    );
    await expect(
      requireAdminPermission(
        req({
          "x-admin-api-key": ADMIN_KEY,
          "x-admin-email": "readonly@accede.io",
        }),
        ADMIN_PERMISSIONS.DRAWS_WRITE,
      ),
    ).rejects.toMatchObject({ code: ERROR_CODES.FORBIDDEN });
  });

  it("finance can record prepayment", async () => {
    vi.mocked(prisma.adminUser.findUnique).mockResolvedValue(
      activeAdmin("finance") as never,
    );
    const admin = await requireAdminPermission(
      req({
        "x-admin-api-key": ADMIN_KEY,
        "x-admin-email": "finance@accede.io",
      }),
      ADMIN_PERMISSIONS.SPONSOR_CAMPAIGNS_PREPAYMENT,
    );
    expect(admin.role).toBe("finance");
  });

  it("finance cannot run draw lifecycle actions", async () => {
    vi.mocked(prisma.adminUser.findUnique).mockResolvedValue(
      activeAdmin("finance") as never,
    );
    await expect(
      requireAdminPermission(
        req({
          "x-admin-api-key": ADMIN_KEY,
          "x-admin-email": "finance@accede.io",
        }),
        ADMIN_PERMISSIONS.DRAWS_LIFECYCLE,
      ),
    ).rejects.toMatchObject({ code: ERROR_CODES.FORBIDDEN });
  });

  it("superadmin can access any permission", async () => {
    vi.mocked(prisma.adminUser.findUnique).mockResolvedValue(
      activeAdmin("superadmin") as never,
    );
    const admin = await requireAdminPermission(
      req({
        "x-admin-api-key": ADMIN_KEY,
        "x-admin-email": "root@accede.io",
      }),
      ADMIN_PERMISSIONS.AUDIT_LOGS_READ,
    );
    expect(admin.role).toBe("superadmin");
  });
});
