import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAdminPermission } from "@/server/auth/admin-auth";
import { ADMIN_PERMISSIONS } from "@/server/auth/admin-permissions";
import { getAdminPayoutById } from "@/server/modules/payouts/payouts.service";
import { payoutIdParamSchema } from "@/server/modules/payouts/payouts.schemas";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getOrCreateRequestId(request);

  try {
    await requireAdminPermission(request, ADMIN_PERMISSIONS.PAYOUTS_READ);
    const { id } = await context.params;
    const parsed = payoutIdParamSchema.safeParse(id);
    if (!parsed.success) {
      throw validationError("Invalid payout id");
    }

    const result = await getAdminPayoutById(parsed.data);
    return jsonSuccess(result, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
