import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAdminPermission } from "@/server/auth/admin-auth";
import { ADMIN_PERMISSIONS } from "@/server/auth/admin-permissions";
import { getEnv } from "@/server/config/env";
import { extractClientIp, hashIpAddress } from "@/server/security/ip-hash";
import {
  canViewSponsorBilling,
  recordPrepaymentAdmin,
} from "@/server/modules/sponsor/sponsor-campaigns.service";
import { recordPrepaymentSchema } from "@/server/modules/sponsor/sponsor.schemas";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getOrCreateRequestId(request);

  try {
    const admin = await requireAdminPermission(
      request,
      ADMIN_PERMISSIONS.SPONSOR_CAMPAIGNS_PREPAYMENT,
    );
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = recordPrepaymentSchema.safeParse(body);
    if (!parsed.success) {
      throw validationError("Invalid prepayment payload", {
        issues: parsed.error.flatten(),
      });
    }

    const clientIp = extractClientIp(request);
    const ipHash = clientIp
      ? hashIpAddress(clientIp, getEnv().IP_HASH_SECRET)
      : null;

    const campaign = await recordPrepaymentAdmin(id, parsed.data, {
      requestId,
      actorId: admin.id,
      ipHash,
      includeBilling: canViewSponsorBilling(admin.role),
    });

    return jsonSuccess(campaign, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
