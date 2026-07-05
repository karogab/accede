import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAuthenticatedUser } from "@/server/auth/current-user";
import { getUserEligibility } from "@/server/modules/eligibility/eligibility.service";
import { serializeEligibilityResult } from "@/server/modules/eligibility/eligibility.serializer";
import { ensureUserRecord } from "@/server/modules/users/users.service";

export async function GET(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    const authUser = await requireAuthenticatedUser(request);
    const user = await ensureUserRecord(authUser);
    const result = await getUserEligibility(user.id);
    return jsonSuccess(
      { eligibility: serializeEligibilityResult(result) },
      requestId,
    );
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
