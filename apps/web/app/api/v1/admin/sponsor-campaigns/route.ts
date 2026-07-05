import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { authenticateAdmin, requireAdminAuthConfigured } from "@/server/auth/admin-auth";
import { getEnv } from "@/server/config/env";
import { extractClientIp, hashIpAddress } from "@/server/security/ip-hash";
import {
  createCampaignAdmin,
  listCampaignsAdmin,
} from "@/server/modules/sponsor/sponsor-campaigns.service";
import {
  adminCampaignListQuerySchema,
  createSponsorCampaignSchema,
} from "@/server/modules/sponsor/sponsor.schemas";

export async function GET(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    requireAdminAuthConfigured();
    await authenticateAdmin(request);
    const parsed = adminCampaignListQuerySchema.safeParse({
      page: request.nextUrl.searchParams.get("page") ?? undefined,
      pageSize: request.nextUrl.searchParams.get("pageSize") ?? undefined,
      status: request.nextUrl.searchParams.get("status") ?? undefined,
    });
    if (!parsed.success) {
      throw validationError("Invalid query parameters", {
        issues: parsed.error.flatten(),
      });
    }

    const result = await listCampaignsAdmin(
      parsed.data.page,
      parsed.data.pageSize,
      parsed.data.status,
    );
    return jsonSuccess(result, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    requireAdminAuthConfigured();
    const admin = await authenticateAdmin(request);
    const body: unknown = await request.json();
    const parsed = createSponsorCampaignSchema.safeParse(body);
    if (!parsed.success) {
      throw validationError("Invalid sponsor campaign payload", {
        issues: parsed.error.flatten(),
      });
    }

    const clientIp = extractClientIp(request);
    const ipHash = clientIp
      ? hashIpAddress(clientIp, getEnv().IP_HASH_SECRET)
      : null;

    const campaign = await createCampaignAdmin(parsed.data, {
      requestId,
      actorId: admin.id,
      ipHash,
    });

    return jsonSuccess(campaign, requestId, 201);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
