import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAuthenticatedUser } from "@/server/auth/current-user";
import { getEnv } from "@/server/config/env";
import { extractClientIp, hashIpAddress } from "@/server/security/ip-hash";
import { completeSponsorSession } from "@/server/modules/sponsor/sponsor-sessions.service";
import { completeSponsorSessionSchema } from "@/server/modules/sponsor/sponsor.schemas";
import { ensureUserRecord } from "@/server/modules/users/users.service";
import {
  enforceRequestRateLimit,
  RATE_LIMITS,
} from "@/server/security/rate-limit";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getOrCreateRequestId(request);

  try {
    const authUser = await requireAuthenticatedUser(request);
    const user = await ensureUserRecord(authUser);
    await enforceRequestRateLimit(
      request,
      "sponsor-session-complete",
      RATE_LIMITS.sponsorSessionComplete,
      user.id,
    );
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = completeSponsorSessionSchema.safeParse(body);
    if (!parsed.success) {
      throw validationError("Invalid completion payload", {
        issues: parsed.error.flatten(),
      });
    }

    const clientIp = extractClientIp(request);
    const ipHash = clientIp
      ? hashIpAddress(clientIp, getEnv().IP_HASH_SECRET)
      : null;

    const result = await completeSponsorSession(
      id,
      user.id,
      parsed.data,
      { ipHash },
    );

    return jsonSuccess(result, requestId, 201);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
