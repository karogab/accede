import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";

export function hashIpAddress(ip: string, secret: string): string {
  return createHash("sha256")
    .update(`${secret}:${ip}`)
    .digest("hex");
}

export function hashUserAgent(userAgent: string, secret: string): string {
  return createHash("sha256")
    .update(`${secret}:ua:${userAgent}`)
    .digest("hex");
}

export function extractClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }

  const realIp = request.headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }

  return null;
}

export function getUtcIsoTimestamp(): string {
  return new Date().toISOString();
}
