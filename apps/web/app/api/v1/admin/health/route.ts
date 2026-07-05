import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { authenticateAdmin, requireAdminAuthConfigured } from "@/server/auth/admin-auth";
import { getUtcIsoTimestamp } from "@/server/security/ip-hash";

export async function GET(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    requireAdminAuthConfigured();
    const admin = await authenticateAdmin(request);

    return jsonSuccess(
      {
        status: "ok" as const,
        admin: {
          id: admin.id,
          email: admin.email,
          role: admin.role,
        },
        timestamp: getUtcIsoTimestamp(),
      },
      requestId,
    );
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
