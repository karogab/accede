import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAdminPermission } from "@/server/auth/admin-auth";
import { ADMIN_PERMISSIONS } from "@/server/auth/admin-permissions";
import { updateJurisdictionAdmin } from "@/server/modules/eligibility/jurisdiction-admin.service";
import { updateJurisdictionSchema } from "@/server/modules/eligibility/eligibility.schemas";
import { extractClientIp, hashIpAddress } from "@/server/security/ip-hash";
import { getEnv } from "@/server/config/env";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const requestId = getOrCreateRequestId(request);

  try {
    const admin = await requireAdminPermission(
      request,
      ADMIN_PERMISSIONS.JURISDICTIONS_WRITE,
    );
    const { id } = await params;
    const body: unknown = await request.json();
    const parsed = updateJurisdictionSchema.safeParse(body);
    if (!parsed.success) {
      throw validationError("Invalid jurisdiction update payload", {
        issues: parsed.error.flatten(),
      });
    }

    const clientIp = extractClientIp(request);
    const ipHash = clientIp
      ? hashIpAddress(clientIp, getEnv().IP_HASH_SECRET)
      : null;

    const jurisdiction = await updateJurisdictionAdmin(id, parsed.data, {
      requestId,
      actorId: admin.id,
      ipHash,
    });

    return jsonSuccess(jurisdiction, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
