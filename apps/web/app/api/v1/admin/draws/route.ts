import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAdminPermission } from "@/server/auth/admin-auth";
import { ADMIN_PERMISSIONS } from "@/server/auth/admin-permissions";
import {
  adminContext,
  createScheduledDraw,
  listDrawsAdminSafe,
} from "@/server/modules/draws/draw.service";
import { createDrawSchema } from "@/server/modules/draws/draw.schemas";
import { validationError } from "@/server/api/errors";
import { extractClientIp, hashIpAddress } from "@/server/security/ip-hash";
import { getEnv } from "@/server/config/env";

export async function GET(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    await requireAdminPermission(request, ADMIN_PERMISSIONS.DRAWS_READ);
    const draws = await listDrawsAdminSafe();
    return jsonSuccess({ draws }, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    const admin = await requireAdminPermission(
      request,
      ADMIN_PERMISSIONS.DRAWS_WRITE,
    );
    const body: unknown = await request.json();
    const parsed = createDrawSchema.safeParse(body);
    if (!parsed.success) {
      throw validationError("Invalid draw payload", {
        issues: parsed.error.flatten(),
      });
    }

    const clientIp = extractClientIp(request);
    const ipHash = clientIp
      ? hashIpAddress(clientIp, getEnv().IP_HASH_SECRET)
      : null;

    const draw = await createScheduledDraw(
      parsed.data,
      adminContext(admin, requestId, ipHash),
    );

    return jsonSuccess(draw, requestId, 201);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
