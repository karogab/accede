import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { getCurrentUser } from "@/server/auth/current-user";
import { ensureUserRecord } from "@/server/modules/users/users.service";
import { getPublicResult } from "@/server/modules/winners/winners.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ dateUtc: string }> },
) {
  const requestId = getOrCreateRequestId(request);

  try {
    const { dateUtc } = await context.params;
    const authUser = await getCurrentUser(request);
    const user = authUser ? await ensureUserRecord(authUser) : null;
    const result = await getPublicResult(dateUtc, user?.id ?? null);
    return jsonSuccess(result, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
