import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAdminPermission } from "@/server/auth/admin-auth";
import { ADMIN_PERMISSIONS } from "@/server/auth/admin-permissions";
import { getAdminAuditLogById } from "@/server/audit/audit-log.service";
import { auditLogIdParamSchema } from "@/server/audit/audit-log.schemas";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getOrCreateRequestId(request);

  try {
    await requireAdminPermission(request, ADMIN_PERMISSIONS.AUDIT_LOGS_READ);
    const { id } = await context.params;
    const parsed = auditLogIdParamSchema.safeParse(id);
    if (!parsed.success) {
      throw validationError("Invalid audit log id");
    }

    const result = await getAdminAuditLogById(parsed.data);
    return jsonSuccess(result, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
