import type { NextRequest } from "next/server";
import {
  getEnv,
  isProduction,
  isRateLimitEnabled,
  isRateLimitFailOpen,
} from "../config/env";
import { rateLimitedError, serviceNotConfiguredError } from "../api/errors";
import { getRedisClient } from "../redis/redis";
import { extractClientIp, hashIpAddress } from "./ip-hash";

export interface RateLimitRule {
  /** Max requests allowed within the window. */
  limit: number;
  /** Fixed-window length in seconds. */
  windowSeconds: number;
}

/**
 * Per-endpoint fixed-window budgets. Tuned for a single human user; adjust with
 * real traffic data before public beta.
 */
export const RATE_LIMITS = {
  freeClaim: { limit: 5, windowSeconds: 60 },
  guessSubmit: { limit: 20, windowSeconds: 60 },
  sponsorSessionStart: { limit: 10, windowSeconds: 60 },
  sponsorSessionComplete: { limit: 20, windowSeconds: 60 },
  legalAcceptance: { limit: 15, windowSeconds: 60 },
  profileUpdate: { limit: 15, windowSeconds: 60 },
} as const satisfies Record<string, RateLimitRule>;

const KEY_PREFIX = "rl";

/**
 * Derives a stable rate-limit identity: authenticated user when known,
 * otherwise a hashed client IP (never a raw IP), otherwise a shared anon bucket.
 */
export function rateLimitIdentity(
  request: NextRequest,
  scope: string,
  userId?: string | null,
): string {
  if (userId) {
    return `${scope}:u:${userId}`;
  }
  const ip = extractClientIp(request);
  if (ip) {
    return `${scope}:ip:${hashIpAddress(ip, getEnv().IP_HASH_SECRET)}`;
  }
  return `${scope}:anon`;
}

/**
 * Enforces a fixed-window limit for `identifier`. Redis is the backend; on
 * backend failure production fails closed (503 SERVICE_NOT_CONFIGURED) unless
 * RATE_LIMIT_FAIL_OPEN is set, while non-production fails open with a warning.
 */
export async function enforceRateLimit(
  identifier: string,
  rule: RateLimitRule,
): Promise<void> {
  if (!isRateLimitEnabled()) {
    return;
  }

  const key = `${KEY_PREFIX}:${identifier}`;
  let count: number;
  try {
    const redis = getRedisClient();
    count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, rule.windowSeconds);
    }
  } catch {
    if (isProduction() && !isRateLimitFailOpen()) {
      throw serviceNotConfiguredError(
        "Rate limiter backend is unavailable; request rejected for safety.",
      );
    }
    console.warn("[rate-limit] backend error, failing open", { key });
    return;
  }

  if (count > rule.limit) {
    throw rateLimitedError("Rate limit exceeded. Please slow down.", {
      limit: rule.limit,
      windowSeconds: rule.windowSeconds,
    });
  }
}

/** Convenience wrapper: derive identity from the request, then enforce. */
export async function enforceRequestRateLimit(
  request: NextRequest,
  scope: string,
  rule: RateLimitRule,
  userId?: string | null,
): Promise<void> {
  await enforceRateLimit(rateLimitIdentity(request, scope, userId), rule);
}
