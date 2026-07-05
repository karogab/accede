import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { getCurrentUser } from "@/server/auth/current-user";
import { previewEligibility } from "@/server/modules/eligibility/eligibility.service";
import { eligibilityCheckSchema } from "@/server/modules/eligibility/eligibility.schemas";
import { serializeEligibilityResult } from "@/server/modules/eligibility/eligibility.serializer";
import { ensureUserRecord } from "@/server/modules/users/users.service";

export async function POST(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    const body: unknown = await request.json();
    const parsed = eligibilityCheckSchema.safeParse(body);
    if (!parsed.success) {
      throw validationError("Invalid eligibility check payload", {
        issues: parsed.error.flatten(),
      });
    }

    const authUser = await getCurrentUser(request);
    if (authUser) {
      await ensureUserRecord(authUser);
    }

    const result = await previewEligibility(parsed.data);
    return jsonSuccess(
      { eligibility: serializeEligibilityResult(result) },
      requestId,
    );
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
