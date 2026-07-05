import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { validationError } from "@/server/api/errors";
import { getDrawByDatePublic } from "@/server/modules/draws/draw.service";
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

    const draw = await getDrawByDatePublic(parsed.data);
    return jsonSuccess(draw, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
