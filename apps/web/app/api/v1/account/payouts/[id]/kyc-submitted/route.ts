import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAuthenticatedUser } from "@/server/auth/current-user";
import { getEnv } from "@/server/config/env";
import { extractClientIp, hashIpAddress } from "@/server/security/ip-hash";
import { ensureUserRecord } from "@/server/modules/users/users.service";
import { markKycSubmittedAsUser } from "@/server/modules/payouts/payouts.service";
import { payoutIdParamSchema } from "@/server/modules/payouts/payouts.schemas";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getOrCreateRequestId(request);

  try {
    const authUser = await requireAuthenticatedUser(request);
    const user = await ensureUserRecord(authUser);
    const { id } = await context.params;
    const parsed = payoutIdParamSchema.safeParse(id);
    if (!parsed.success) {
      throw validationError("Invalid payout id");
    }

    const clientIp = extractClientIp(request);
    const ipHash = clientIp
      ? hashIpAddress(clientIp, getEnv().IP_HASH_SECRET)
      : null;

    const result = await markKycSubmittedAsUser(parsed.data, user.id, {
      requestId,
      actorType: "user",
      actorId: user.id,
      ipHash,
    });
    return jsonSuccess(result, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
