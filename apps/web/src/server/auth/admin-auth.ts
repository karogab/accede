import type { AuthenticatedAdmin } from "@accede/shared";
import type { NextRequest } from "next/server";
import { prisma } from "../db/prisma";
import {
  getEnv,
  isAdminAuthConfigured,
  isDevelopment,
} from "../config/env";
import { forbiddenError, unauthorizedError } from "../api/errors";

const ADMIN_API_KEY_HEADER = "x-admin-api-key";

export async function authenticateAdmin(
  request: NextRequest,
): Promise<AuthenticatedAdmin> {
  if (!isAdminAuthConfigured()) {
    if (isDevelopment()) {
      throw unauthorizedError(
        "Admin authentication is not configured. Set ADMIN_API_KEY (min 32 chars) for local admin API access.",
      );
    }

    throw forbiddenError("Admin API access is disabled.");
  }

  const providedKey = request.headers.get(ADMIN_API_KEY_HEADER);
  const expectedKey = getEnv().ADMIN_API_KEY;

  if (!providedKey || providedKey !== expectedKey) {
    throw unauthorizedError("Invalid admin credentials.");
  }

  const adminEmail = request.headers.get("x-admin-email");
  if (!adminEmail) {
    throw unauthorizedError("Missing x-admin-email header for admin context.");
  }

  const admin = await prisma.adminUser.findUnique({
    where: { email: adminEmail.toLowerCase() },
  });

  if (!admin || admin.status !== "active") {
    throw forbiddenError("Admin account is not active.");
  }

  await prisma.adminUser.update({
    where: { id: admin.id },
    data: { lastLoginAt: new Date() },
  });

  return {
    id: admin.id,
    email: admin.email,
    role: admin.role,
    mfaEnabled: admin.mfaEnabled,
  };
}

export function requireAdminAuthConfigured(): void {
  if (!isAdminAuthConfigured() && !isDevelopment()) {
    throw forbiddenError("Admin API access is disabled.");
  }
}
