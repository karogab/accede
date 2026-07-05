import { randomUUID } from "node:crypto";
import { REQUEST_ID_HEADER } from "@accede/shared";
import type { NextRequest } from "next/server";

export function generateRequestId(): string {
  return randomUUID();
}

export function getOrCreateRequestId(request: NextRequest): string {
  const existing = request.headers.get(REQUEST_ID_HEADER);
  if (existing && existing.length > 0 && existing.length <= 64) {
    return existing;
  }
  return generateRequestId();
}
