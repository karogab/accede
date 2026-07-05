import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { authenticateCron } from "@/server/auth/cron-auth";
import { expireStaleAdSessions } from "@/server/modules/sponsor/sponsor-campaigns.service";

export async function POST(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    authenticateCron(request);
    const result = await expireStaleAdSessions();
    return jsonSuccess(result, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
