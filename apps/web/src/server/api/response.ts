import {
  AppError,
  ERROR_CODES,
  createErrorEnvelope,
  createSuccessEnvelope,
  isAppError,
} from "@accede/shared";
import { NextResponse } from "next/server";
import { withRequestIdHeader, securityHeaders } from "../security/headers";
import { captureException } from "../observability/logger";

export function jsonSuccess<T>(
  data: T,
  requestId: string,
  status = 200,
): NextResponse {
  const body = createSuccessEnvelope(data, requestId);
  return NextResponse.json(body, {
    status,
    headers: {
      ...securityHeaders(),
      ...Object.fromEntries(withRequestIdHeader(new Headers(), requestId)),
    },
  });
}

export function jsonError(
  error: AppError,
  requestId: string,
): NextResponse {
  const body = createErrorEnvelope(
    {
      code: error.code,
      message: error.message,
      ...(error.details ? { details: error.details } : {}),
    },
    requestId,
  );

  return NextResponse.json(body, {
    status: error.statusCode,
    headers: {
      ...securityHeaders(),
      ...Object.fromEntries(withRequestIdHeader(new Headers(), requestId)),
    },
  });
}

export function handleRouteError(
  error: unknown,
  requestId: string,
): NextResponse {
  if (isAppError(error)) {
    return jsonError(error, requestId);
  }

  captureException(error, { requestId });

  const internal = new AppError(
    ERROR_CODES.INTERNAL_ERROR,
    "Internal server error",
    500,
  );

  return jsonError(internal, requestId);
}

export { createSuccessEnvelope, createErrorEnvelope };
