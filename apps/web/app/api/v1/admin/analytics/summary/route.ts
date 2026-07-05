import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAdminPermission } from "@/server/auth/admin-auth";
import { ADMIN_PERMISSIONS } from "@/server/auth/admin-permissions";
import { getAnalyticsSummary } from "@/server/modules/analytics/analytics.service";
import { analyticsSummaryQuerySchema } from "@/server/modules/analytics/analytics.schemas";

export async function GET(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    await requireAdminPermission(request, ADMIN_PERMISSIONS.ANALYTICS_READ);

    const params = request.nextUrl.searchParams;
    const parsed = analyticsSummaryQuerySchema.safeParse({
      from: params.get("from") ?? undefined,
      to: params.get("to") ?? undefined,
      page: params.get("page") ?? undefined,
      pageSize: params.get("pageSize") ?? undefined,
    });
    if (!parsed.success) {
      throw validationError("Invalid query parameters", {
        issues: parsed.error.flatten(),
      });
    }

    const summary = await getAnalyticsSummary(parsed.data);
    return jsonSuccess(summary, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
