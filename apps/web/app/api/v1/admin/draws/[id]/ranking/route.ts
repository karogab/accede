import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { authenticateAdmin, requireAdminAuthConfigured } from "@/server/auth/admin-auth";
import { getAdminDrawRanking } from "@/server/modules/winners/winners.service";
import { adminRankingQuerySchema } from "@/server/modules/winners/winners.schemas";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getOrCreateRequestId(request);

  try {
    requireAdminAuthConfigured();
    await authenticateAdmin(request);
    const { id } = await context.params;
    const parsed = adminRankingQuerySchema.safeParse({
      page: request.nextUrl.searchParams.get("page") ?? undefined,
      pageSize: request.nextUrl.searchParams.get("pageSize") ?? undefined,
    });
    if (!parsed.success) {
      throw validationError("Invalid query parameters", {
        issues: parsed.error.flatten(),
      });
    }

    const result = await getAdminDrawRanking(
      id,
      parsed.data.page,
      parsed.data.pageSize,
    );
    return jsonSuccess(result, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
