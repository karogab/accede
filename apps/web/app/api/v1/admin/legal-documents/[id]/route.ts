import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAdminPermission } from "@/server/auth/admin-auth";
import { ADMIN_PERMISSIONS } from "@/server/auth/admin-permissions";
import { updateLegalDocumentAdmin } from "@/server/modules/eligibility/jurisdiction-admin.service";
import { updateLegalDocumentSchema } from "@/server/modules/eligibility/eligibility.schemas";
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
      ADMIN_PERMISSIONS.LEGAL_DOCUMENTS_WRITE,
    );
    const { id } = await params;
    const body: unknown = await request.json();
    const parsed = updateLegalDocumentSchema.safeParse(body);
    if (!parsed.success) {
      throw validationError("Invalid legal document update payload", {
        issues: parsed.error.flatten(),
      });
    }

    const clientIp = extractClientIp(request);
    const ipHash = clientIp
      ? hashIpAddress(clientIp, getEnv().IP_HASH_SECRET)
      : null;

    const document = await updateLegalDocumentAdmin(id, parsed.data, {
      requestId,
      actorId: admin.id,
      ipHash,
    });

    return jsonSuccess(
      {
        id: document.id,
        slug: document.slug,
        version: document.version,
        status: document.status,
        publishedAt: document.publishedAt?.toISOString() ?? null,
      },
      requestId,
    );
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
