import type { NextRequest } from "next/server";
import { z } from "zod";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAdminPermission } from "@/server/auth/admin-auth";
import { ADMIN_PERMISSIONS } from "@/server/auth/admin-permissions";
import { listLegalAcceptancesAdmin } from "@/server/modules/eligibility/jurisdiction-admin.service";

const querySchema = z.object({
  userId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export async function GET(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    await requireAdminPermission(
      request,
      ADMIN_PERMISSIONS.LEGAL_ACCEPTANCES_READ,
    );
    const parsed = querySchema.safeParse({
      userId: request.nextUrl.searchParams.get("userId") ?? undefined,
      page: request.nextUrl.searchParams.get("page") ?? undefined,
      pageSize: request.nextUrl.searchParams.get("pageSize") ?? undefined,
    });
    if (!parsed.success) {
      throw validationError("Invalid query parameters", {
        issues: parsed.error.flatten(),
      });
    }
    const result = await listLegalAcceptancesAdmin(
      parsed.data.page,
      parsed.data.pageSize,
      parsed.data.userId,
    );
    return jsonSuccess(result, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
