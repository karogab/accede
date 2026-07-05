import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAuthenticatedUser } from "@/server/auth/current-user";
import { updateProfileSchema } from "@/server/modules/eligibility/eligibility.schemas";
import { updateUserProfile } from "@/server/modules/users/users.service";
import { ensureUserRecord } from "@/server/modules/users/users.service";
import {
  enforceRequestRateLimit,
  RATE_LIMITS,
} from "@/server/security/rate-limit";

export async function PATCH(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    const authUser = await requireAuthenticatedUser(request);
    const user = await ensureUserRecord(authUser);
    await enforceRequestRateLimit(
      request,
      "profile-update",
      RATE_LIMITS.profileUpdate,
      user.id,
    );

    const body: unknown = await request.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      throw validationError("Invalid profile payload", {
        issues: parsed.error.flatten(),
      });
    }

    const profile = await updateUserProfile(user.id, parsed.data);
    return jsonSuccess(
      {
        profile: {
          countryCode: profile.countryCode,
          regionCode: profile.regionCode,
          residencyCountryCode: profile.residencyCountryCode,
          jurisdictionId: profile.jurisdictionId,
          hasDateOfBirth: profile.dateOfBirth !== null,
        },
      },
      requestId,
    );
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
