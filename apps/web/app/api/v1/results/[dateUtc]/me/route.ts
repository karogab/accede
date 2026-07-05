import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAuthenticatedUser } from "@/server/auth/current-user";
import { ensureUserRecord } from "@/server/modules/users/users.service";
import { getUserResultForDraw } from "@/server/modules/winners/winners.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ dateUtc: string }> },
) {
  const requestId = getOrCreateRequestId(request);

  try {
    const authUser = await requireAuthenticatedUser(request);
    const user = await ensureUserRecord(authUser);
    const { dateUtc } = await context.params;
    const result = await getUserResultForDraw(user.id, dateUtc);
    return jsonSuccess(result, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
