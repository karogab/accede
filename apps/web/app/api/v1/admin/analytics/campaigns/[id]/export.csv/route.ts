import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError } from "@/server/api/response";
import { requireAdminPermission } from "@/server/auth/admin-auth";
import { ADMIN_PERMISSIONS } from "@/server/auth/admin-permissions";
import { getCampaignReport } from "@/server/modules/analytics/analytics.service";
import { buildCampaignReportCsv } from "@/server/modules/analytics/analytics.csv";
import {
  campaignIdParamSchema,
  campaignReportQuerySchema,
} from "@/server/modules/analytics/analytics.schemas";
import { securityHeaders, withRequestIdHeader } from "@/server/security/headers";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getOrCreateRequestId(request);

  try {
    await requireAdminPermission(request, ADMIN_PERMISSIONS.ANALYTICS_READ);

    const { id } = await context.params;
    const parsedId = campaignIdParamSchema.safeParse(id);
    if (!parsedId.success) {
      throw validationError("Invalid campaign id");
    }

    const params = request.nextUrl.searchParams;
    const parsedQuery = campaignReportQuerySchema.safeParse({
      from: params.get("from") ?? undefined,
      to: params.get("to") ?? undefined,
    });
    if (!parsedQuery.success) {
      throw validationError("Invalid query parameters", {
        issues: parsedQuery.error.flatten(),
      });
    }

    const report = await getCampaignReport(parsedId.data, parsedQuery.data);
    const csv = buildCampaignReportCsv(report);

    const headers = new Headers({
      ...securityHeaders(),
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="campaign-${parsedId.data}-report.csv"`,
    });

    return new NextResponse(csv, {
      status: 200,
      headers: withRequestIdHeader(headers, requestId),
    });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
