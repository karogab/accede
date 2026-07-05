import type { NextRequest } from "next/server";
import { checkDatabaseConnection } from "@accede/database";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { getUtcIsoTimestamp } from "@/server/security/ip-hash";
import { checkRedisConnection } from "@/server/redis/redis";

export async function GET(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    const [databaseOk, redisOk] = await Promise.all([
      checkDatabaseConnection(),
      checkRedisConnection(),
    ]);

    const status = databaseOk && redisOk ? "ok" : "degraded";

    return jsonSuccess(
      {
        status,
        api: "ok" as const,
        database: databaseOk ? ("ok" as const) : ("error" as const),
        redis: redisOk ? ("ok" as const) : ("error" as const),
        timestamp: getUtcIsoTimestamp(),
      },
      requestId,
      status === "ok" ? 200 : 503,
    );
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
