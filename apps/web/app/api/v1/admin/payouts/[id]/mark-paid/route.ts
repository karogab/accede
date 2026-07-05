import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAdminPermission } from "@/server/auth/admin-auth";
import { ADMIN_PERMISSIONS } from "@/server/auth/admin-permissions";
import { getEnv } from "@/server/config/env";
import { extractClientIp, hashIpAddress } from "@/server/security/ip-hash";
import { markPayoutPaid } from "@/server/modules/payouts/payouts.service";
import {
  payoutIdParamSchema,
  payoutMarkPaidSchema,
} from "@/server/modules/payouts/payouts.schemas";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getOrCreateRequestId(request);

  try {
    const admin = await requireAdminPermission(
      request,
      ADMIN_PERMISSIONS.PAYOUTS_WRITE,
    );
    const { id } = await context.params;
    const parsedId = payoutIdParamSchema.safeParse(id);
    if (!parsedId.success) {
      throw validationError("Invalid payout id");
    }
    const body: unknown = await request.json();
    const parsed = payoutMarkPaidSchema.safeParse(body);
    if (!parsed.success) {
      throw validationError("Invalid mark-paid payload", {
        issues: parsed.error.flatten(),
      });
    }

    const clientIp = extractClientIp(request);
    const ipHash = clientIp
      ? hashIpAddress(clientIp, getEnv().IP_HASH_SECRET)
      : null;

    const result = await markPayoutPaid(parsedId.data, parsed.data, {
      requestId,
      actorType: "admin",
      actorId: admin.id,
      ipHash,
    });
    return jsonSuccess(result, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
