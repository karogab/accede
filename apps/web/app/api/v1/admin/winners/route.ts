import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAdminPermission } from "@/server/auth/admin-auth";
import { ADMIN_PERMISSIONS } from "@/server/auth/admin-permissions";
import { getAdminWinners } from "@/server/modules/winners/winners.service";
import { adminWinnersQuerySchema } from "@/server/modules/winners/winners.schemas";

export async function GET(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    await requireAdminPermission(request, ADMIN_PERMISSIONS.WINNERS_READ);
    const parsed = adminWinnersQuerySchema.safeParse({
      page: request.nextUrl.searchParams.get("page") ?? undefined,
      pageSize: request.nextUrl.searchParams.get("pageSize") ?? undefined,
      drawId: request.nextUrl.searchParams.get("drawId") ?? undefined,
      userId: request.nextUrl.searchParams.get("userId") ?? undefined,
      status: request.nextUrl.searchParams.get("status") ?? undefined,
    });
    if (!parsed.success) {
      throw validationError("Invalid query parameters", {
        issues: parsed.error.flatten(),
      });
    }

    const result = await getAdminWinners(parsed.data);
    return jsonSuccess(result, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
