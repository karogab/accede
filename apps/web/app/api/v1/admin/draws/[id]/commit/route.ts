import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAdminPermission } from "@/server/auth/admin-auth";
import { ADMIN_PERMISSIONS } from "@/server/auth/admin-permissions";
import {
  adminContext,
  commitDraw,
} from "@/server/modules/draws/draw.service";
import { drawIdParamSchema } from "@/server/modules/draws/draw.schemas";
import { validationError } from "@/server/api/errors";
import { extractClientIp, hashIpAddress } from "@/server/security/ip-hash";
import { getEnv } from "@/server/config/env";

interface RouteParams {
  params: Promise<{ id: string }>;
}

async function handleAdminDrawAction(
  request: NextRequest,
  params: RouteParams["params"],
  action: (id: string, context: ReturnType<typeof adminContext>) => Promise<unknown>,
) {
  const requestId = getOrCreateRequestId(request);

  try {
    const admin = await requireAdminPermission(
      request,
      ADMIN_PERMISSIONS.DRAWS_LIFECYCLE,
    );
    const { id } = await params;
    const parsed = drawIdParamSchema.safeParse(id);
    if (!parsed.success) {
      throw validationError("Invalid draw id");
    }

    const clientIp = extractClientIp(request);
    const ipHash = clientIp
      ? hashIpAddress(clientIp, getEnv().IP_HASH_SECRET)
      : null;

    const result = await action(parsed.data, adminContext(admin, requestId, ipHash));
    return jsonSuccess(result, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}

export async function POST(
  request: NextRequest,
  { params }: RouteParams,
) {
  return handleAdminDrawAction(request, params, commitDraw);
}
