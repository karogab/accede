import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { validationError } from "@/server/api/errors";
import { getDrawVerification } from "@/server/modules/draws/draw.service";
import { dateUtcParamSchema } from "@/server/modules/draws/draw.schemas";

interface RouteParams {
  params: Promise<{ dateUtc: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const requestId = getOrCreateRequestId(request);

  try {
    const { dateUtc } = await params;
    const parsed = dateUtcParamSchema.safeParse(dateUtc);
    if (!parsed.success) {
      throw validationError("Invalid dateUtc parameter");
    }

    const verification = await getDrawVerification(parsed.data);
    return jsonSuccess(verification, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
