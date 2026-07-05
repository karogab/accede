import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { getCurrentDrawPublic } from "@/server/modules/draws/draw.service";

export async function GET(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    const draw = await getCurrentDrawPublic();
    return jsonSuccess(draw, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
