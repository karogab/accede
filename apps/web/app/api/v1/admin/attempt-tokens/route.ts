import type { NextRequest } from "next/server";
import { z } from "zod";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAdminPermission } from "@/server/auth/admin-auth";
import { ADMIN_PERMISSIONS } from "@/server/auth/admin-permissions";
import { listAttemptTokensAdmin } from "@/server/modules/attempts/attempts.service";

const querySchema = z.object({
  drawId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  source: z.enum(["free", "sponsor_ad"]).optional(),
  status: z.enum(["issued", "consumed", "revoked", "expired"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export async function GET(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    await requireAdminPermission(request, ADMIN_PERMISSIONS.ATTEMPT_TOKENS_READ);

    const parsed = querySchema.safeParse({
      drawId: request.nextUrl.searchParams.get("drawId") ?? undefined,
      userId: request.nextUrl.searchParams.get("userId") ?? undefined,
      source: request.nextUrl.searchParams.get("source") ?? undefined,
      status: request.nextUrl.searchParams.get("status") ?? undefined,
      page: request.nextUrl.searchParams.get("page") ?? undefined,
      pageSize: request.nextUrl.searchParams.get("pageSize") ?? undefined,
    });

    if (!parsed.success) {
      throw validationError("Invalid query parameters", {
        issues: parsed.error.flatten(),
      });
    }

    const result = await listAttemptTokensAdmin(parsed.data);
    return jsonSuccess(result, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
