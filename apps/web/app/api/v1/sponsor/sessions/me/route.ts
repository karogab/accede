import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAuthenticatedUser } from "@/server/auth/current-user";
import { getMySponsorSession } from "@/server/modules/sponsor/sponsor-sessions.service";
import { sponsorSessionQuerySchema } from "@/server/modules/sponsor/sponsor.schemas";
import { ensureUserRecord } from "@/server/modules/users/users.service";

export async function GET(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    const authUser = await requireAuthenticatedUser(request);
    const user = await ensureUserRecord(authUser);
    const parsed = sponsorSessionQuerySchema.safeParse({
      draw: request.nextUrl.searchParams.get("draw") ?? undefined,
    });
    if (!parsed.success) {
      throw validationError("Invalid query parameters", {
        issues: parsed.error.flatten(),
      });
    }

    const result = await getMySponsorSession(user.id, parsed.data.draw);
    return jsonSuccess(result, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
