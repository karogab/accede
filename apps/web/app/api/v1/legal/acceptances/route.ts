import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAuthenticatedUser } from "@/server/auth/current-user";
import { recordLegalAcceptances } from "@/server/modules/eligibility/legal.service";
import { legalAcceptanceSchema } from "@/server/modules/eligibility/eligibility.schemas";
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
      "legal-acceptance",
      RATE_LIMITS.legalAcceptance,
      user.id,
    );

    const body: unknown = await request.json();
    const parsed = legalAcceptanceSchema.safeParse(body);
    if (!parsed.success) {
      throw validationError("Invalid legal acceptance payload", {
        issues: parsed.error.flatten(),
      });
    }

    const result = await recordLegalAcceptances({
      userId: user.id,
      documentIds: parsed.data.documentIds,
      request,
    });

    return jsonSuccess(result, requestId, 201);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
