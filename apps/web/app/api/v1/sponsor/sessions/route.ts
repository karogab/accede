import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAuthenticatedUser } from "@/server/auth/current-user";
import { getEnv } from "@/server/config/env";
import { extractClientIp, hashIpAddress } from "@/server/security/ip-hash";
import { startSponsorSession } from "@/server/modules/sponsor/sponsor-sessions.service";
import { ensureUserRecord } from "@/server/modules/users/users.service";
import { verifyTurnstileIfRequired } from "@/server/security/turnstile";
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
      "sponsor-session-start",
      RATE_LIMITS.sponsorSessionStart,
      user.id,
    );
    await verifyTurnstileIfRequired(
      request.headers.get("x-turnstile-token"),
    );
    const clientIp = extractClientIp(request);
    const ipHash = clientIp
      ? hashIpAddress(clientIp, getEnv().IP_HASH_SECRET)
      : null;
    const deviceFingerprint = request.headers.get("x-device-fingerprint");
    const deviceFingerprintHash = deviceFingerprint
      ? hashIpAddress(deviceFingerprint, getEnv().IP_HASH_SECRET)
      : null;

    const result = await startSponsorSession(user.id, {
      ipHash,
      deviceFingerprintHash,
    });

    return jsonSuccess(result, requestId, 201);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
