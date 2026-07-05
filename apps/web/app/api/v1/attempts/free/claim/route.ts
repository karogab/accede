import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAuthenticatedUser } from "@/server/auth/current-user";
import { claimFreeAttemptToken } from "@/server/modules/attempts/attempts.service";
import { ensureUserRecord } from "@/server/modules/users/users.service";
import {
  enforceRequestRateLimit,
  RATE_LIMITS,
} from "@/server/security/rate-limit";

export async function POST(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    const authUser = await requireAuthenticatedUser(request);
    const user = await ensureUserRecord(authUser);
    await enforceRequestRateLimit(
      request,
      "free-claim",
      RATE_LIMITS.freeClaim,
      user.id,
    );
    const result = await claimFreeAttemptToken(user.id);
    return jsonSuccess(result, requestId, 201);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
