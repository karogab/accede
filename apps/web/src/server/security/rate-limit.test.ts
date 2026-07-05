import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as env from "../config/env";
import * as redis from "../redis/redis";
import {
  enforceRateLimit,
  rateLimitIdentity,
  RATE_LIMITS,
} from "./rate-limit";

vi.mock("../config/env", async () => {
  const actual = await vi.importActual<typeof import("../config/env")>(
    "../config/env",
  );
  return {
    ...actual,
    getEnv: vi.fn(() => ({
      IP_HASH_SECRET: "test-ip-hash-secret-minimum-32-characters-long",
    })),
    isProduction: vi.fn(() => false),
    isRateLimitEnabled: vi.fn(() => true),
    isRateLimitFailOpen: vi.fn(() => false),
  };
});

vi.mock("../redis/redis", () => ({
  getRedisClient: vi.fn(),
}));

function mockRedis(incrValue: number | (() => Promise<number>)): void {
  vi.mocked(redis.getRedisClient).mockReturnValue({
    incr: vi.fn(
      typeof incrValue === "function"
        ? incrValue
        : async () => incrValue,
    ),
    expire: vi.fn(async () => 1),
  } as unknown as ReturnType<typeof redis.getRedisClient>);
}

const rule = { limit: 3, windowSeconds: 60 };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(env.isRateLimitEnabled).mockReturnValue(true);
  vi.mocked(env.isProduction).mockReturnValue(false);
  vi.mocked(env.isRateLimitFailOpen).mockReturnValue(false);
});

describe("enforceRateLimit", () => {
  it("allows requests under the limit", async () => {
    mockRedis(1);
    await expect(enforceRateLimit("scope:u:1", rule)).resolves.toBeUndefined();
  });

  it("throws 429 when the limit is exceeded", async () => {
    mockRedis(4);
    await expect(enforceRateLimit("scope:u:1", rule)).rejects.toMatchObject({
      code: "RATE_LIMITED",
      statusCode: 429,
    });
  });

  it("is a no-op when disabled", async () => {
    vi.mocked(env.isRateLimitEnabled).mockReturnValue(false);
    mockRedis(999);
    await expect(enforceRateLimit("scope:u:1", rule)).resolves.toBeUndefined();
  });

  it("fails closed in production on backend error", async () => {
    vi.mocked(env.isProduction).mockReturnValue(true);
    mockRedis(async () => {
      throw new Error("redis down");
    });
    await expect(enforceRateLimit("scope:u:1", rule)).rejects.toMatchObject({
      code: "SERVICE_NOT_CONFIGURED",
      statusCode: 503,
    });
  });

  it("fails open outside production on backend error", async () => {
    vi.mocked(env.isProduction).mockReturnValue(false);
    mockRedis(async () => {
      throw new Error("redis down");
    });
    await expect(enforceRateLimit("scope:u:1", rule)).resolves.toBeUndefined();
  });

  it("allows fail-open override in production", async () => {
    vi.mocked(env.isProduction).mockReturnValue(true);
    vi.mocked(env.isRateLimitFailOpen).mockReturnValue(true);
    mockRedis(async () => {
      throw new Error("redis down");
    });
    await expect(enforceRateLimit("scope:u:1", rule)).resolves.toBeUndefined();
  });
});

describe("rateLimitIdentity", () => {
  const request = new NextRequest("http://localhost/api/v1/guesses", {
    method: "POST",
    headers: { "x-forwarded-for": "203.0.113.9" },
  });

  it("prefers the authenticated user id", () => {
    expect(rateLimitIdentity(request, "guess", "user-1")).toBe(
      "guess:u:user-1",
    );
  });

  it("falls back to a hashed IP, never the raw IP", () => {
    const identity = rateLimitIdentity(request, "guess");
    expect(identity.startsWith("guess:ip:")).toBe(true);
    expect(identity).not.toContain("203.0.113.9");
  });

  it("uses a shared anon bucket without user or IP", () => {
    const bare = new NextRequest("http://localhost/api/v1/guesses", {
      method: "POST",
    });
    expect(rateLimitIdentity(bare, "guess")).toBe("guess:anon");
  });
});

describe("RATE_LIMITS", () => {
  it("defines budgets for all guarded endpoints", () => {
    expect(Object.keys(RATE_LIMITS)).toEqual(
      expect.arrayContaining([
        "freeClaim",
        "guessSubmit",
        "sponsorSessionStart",
        "sponsorSessionComplete",
        "legalAcceptance",
        "profileUpdate",
      ]),
    );
  });
});
