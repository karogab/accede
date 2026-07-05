import type { NextRequest } from "next/server";
import { getEnv } from "../config/env";
import { cronUnauthorizedError } from "../modules/draws/draw.errors";

const CRON_SECRET_HEADER = "authorization";

export function authenticateCron(request: NextRequest): void {
  const secret = process.env.CRON_SECRET;
  // Deny by default: a missing or too-short secret rejects in ALL environments,
  // so a misconfigured production deploy can never expose cron endpoints.
  if (!secret || secret.length < 32) {
    throw cronUnauthorizedError();
  }

  const authHeader = request.headers.get(CRON_SECRET_HEADER);
  const bearer = authHeader?.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length)
    : null;
  const headerSecret = request.headers.get("x-cron-secret");
  const provided = bearer ?? headerSecret;

  if (!provided || provided !== secret) {
    throw cronUnauthorizedError();
  }

  void getEnv();
}

export function isCronConfigured(): boolean {
  const secret = process.env.CRON_SECRET;
  return Boolean(secret && secret.length >= 32);
}
