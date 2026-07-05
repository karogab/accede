import type { NextRequest } from "next/server";
import { checkDatabaseConnection } from "@accede/database";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAdminPermission } from "@/server/auth/admin-auth";
import {
  ADMIN_PERMISSIONS,
  permissionsForRole,
} from "@/server/auth/admin-permissions";
import { checkRedisConnection } from "@/server/redis/redis";
import { getUtcIsoTimestamp } from "@/server/security/ip-hash";

export async function GET(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    const admin = await requireAdminPermission(
      request,
      ADMIN_PERMISSIONS.ADMIN_READ,
    );

    const [databaseOk, redisOk] = await Promise.all([
      checkDatabaseConnection().catch(() => false),
      checkRedisConnection().catch(() => false),
    ]);

    const status = databaseOk ? "ok" : "degraded";

    return jsonSuccess(
      {
        status,
        api: "ok" as const,
        database: databaseOk ? ("ok" as const) : ("error" as const),
        redis: redisOk ? ("ok" as const) : ("unavailable" as const),
        serverTimeUtc: getUtcIsoTimestamp(),
        admin: {
          id: admin.id,
          role: admin.role,
          permissionCount: permissionsForRole(admin.role).length,
        },
      },
      requestId,
      status === "ok" ? 200 : 503,
    );
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
