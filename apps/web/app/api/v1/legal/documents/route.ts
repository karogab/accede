import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { getCurrentUser, requireAuthenticatedUser } from "@/server/auth/current-user";
import { listApplicableLegalDocuments } from "@/server/modules/eligibility/legal.service";
import { legalDocumentsQuerySchema } from "@/server/modules/eligibility/eligibility.schemas";
import { ensureUserRecord } from "@/server/modules/users/users.service";

export async function GET(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    const authUser = await getCurrentUser(request);
    const parsed = legalDocumentsQuerySchema.safeParse({
      countryCode: request.nextUrl.searchParams.get("countryCode") ?? undefined,
      regionCode: request.nextUrl.searchParams.get("regionCode") ?? undefined,
      locale: request.nextUrl.searchParams.get("locale") ?? undefined,
    });

    if (!parsed.success) {
      throw validationError("Invalid query parameters", {
        issues: parsed.error.flatten(),
      });
    }

    let userId: string | undefined;
    if (authUser) {
      const user = await ensureUserRecord(authUser);
      userId = user.id;
    } else if (!parsed.data.countryCode) {
      await requireAuthenticatedUser(request);
    }

    const documents = await listApplicableLegalDocuments({
      userId,
      countryCode: parsed.data.countryCode,
      regionCode: parsed.data.regionCode ?? null,
      locale: parsed.data.locale,
    });

    return jsonSuccess({ documents }, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
