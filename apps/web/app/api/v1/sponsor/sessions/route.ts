import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAuthenticatedUser } from "@/server/auth/current-user";
import { getEnv } from "@/server/config/env";
import { extractClientIp, hashIpAddress } from "@/server/security/ip-hash";
import { startSponsorSession } from "@/server/modules/sponsor/sponsor-sessions.service";
import { ensureUserRecord } from "@/server/modules/users/users.service";

export async function POST(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    const authUser = await requireAuthenticatedUser(request);
    const user = await ensureUserRecord(authUser);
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
