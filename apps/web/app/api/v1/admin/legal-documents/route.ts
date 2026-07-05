import type { NextRequest } from "next/server";
import { z } from "zod";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAdminPermission } from "@/server/auth/admin-auth";
import { ADMIN_PERMISSIONS } from "@/server/auth/admin-permissions";
import {
  createLegalDocumentAdmin,
  listLegalDocumentsAdmin,
} from "@/server/modules/eligibility/jurisdiction-admin.service";
import { createLegalDocumentSchema } from "@/server/modules/eligibility/eligibility.schemas";
import { extractClientIp, hashIpAddress } from "@/server/security/ip-hash";
import { getEnv } from "@/server/config/env";

const querySchema = z.object({
  jurisdictionId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export async function GET(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    await requireAdminPermission(request, ADMIN_PERMISSIONS.LEGAL_DOCUMENTS_READ);
    const parsed = querySchema.safeParse({
      jurisdictionId:
        request.nextUrl.searchParams.get("jurisdictionId") ?? undefined,
      page: request.nextUrl.searchParams.get("page") ?? undefined,
      pageSize: request.nextUrl.searchParams.get("pageSize") ?? undefined,
    });
    if (!parsed.success) {
      throw validationError("Invalid query parameters", {
        issues: parsed.error.flatten(),
      });
    }
    const result = await listLegalDocumentsAdmin(
      parsed.data.page,
      parsed.data.pageSize,
      parsed.data.jurisdictionId,
    );
    return jsonSuccess(result, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    const admin = await requireAdminPermission(
      request,
      ADMIN_PERMISSIONS.LEGAL_DOCUMENTS_WRITE,
    );
    const body: unknown = await request.json();
    const parsed = createLegalDocumentSchema.safeParse(body);
    if (!parsed.success) {
      throw validationError("Invalid legal document payload", {
        issues: parsed.error.flatten(),
      });
    }

    const clientIp = extractClientIp(request);
    const ipHash = clientIp
      ? hashIpAddress(clientIp, getEnv().IP_HASH_SECRET)
      : null;

    const document = await createLegalDocumentAdmin(parsed.data, {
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
      },
      requestId,
      201,
    );
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
