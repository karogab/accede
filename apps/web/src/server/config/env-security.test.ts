import { afterEach, describe, expect, it } from "vitest";
import {
  getPayoutMinimumThreshold,
  isDevAuthAllowed,
  isRateLimitEnabled,
  resetEnvCache,
} from "./env";
import { verifyTurnstileIfRequired } from "../security/turnstile";

const snapshot = { ...process.env };

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in snapshot)) {
      delete process.env[key];
    }
  }
  Object.assign(process.env, snapshot);
  resetEnvCache();
});

function setEnv(overrides: Record<string, string>): void {
  Object.assign(process.env, overrides);
  resetEnvCache();
}

describe("dev auth gating", () => {
  it("is DISABLED in production even with dev flags set", () => {
    setEnv({
      NODE_ENV: "production",
      AUTH_PROVIDER: "dev",
      DEV_AUTH_ENABLED: "true",
    });
    expect(isDevAuthAllowed()).toBe(false);
  });

  it("is enabled only in development with the full triple gate", () => {
    setEnv({
      NODE_ENV: "development",
      AUTH_PROVIDER: "dev",
      DEV_AUTH_ENABLED: "true",
    });
    expect(isDevAuthAllowed()).toBe(true);
  });
});

describe("rate limit enablement", () => {
  it("is skipped under NODE_ENV=test", () => {
    setEnv({ NODE_ENV: "test", RATE_LIMIT_ENABLED: "true" });
    expect(isRateLimitEnabled()).toBe(false);
  });

  it("is active in production by default", () => {
    setEnv({ NODE_ENV: "production", RATE_LIMIT_ENABLED: "true" });
    expect(isRateLimitEnabled()).toBe(true);
  });
});

describe("payout threshold safety", () => {
  it("returns null in production when unset (no fake approved threshold)", () => {
    setEnv({ NODE_ENV: "production" });
    delete process.env.PAYOUT_MINIMUM_THRESHOLD;
    resetEnvCache();
    expect(getPayoutMinimumThreshold()).toBeNull();
  });
});

describe("turnstile required behavior", () => {
  it("rejects when required but no token is provided", async () => {
    setEnv({
      NODE_ENV: "production",
      TURNSTILE_REQUIRED: "true",
      TURNSTILE_SECRET_KEY: "secret-key",
    });
    await expect(verifyTurnstileIfRequired(undefined)).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it("rejects when required but no secret is configured", async () => {
    setEnv({ NODE_ENV: "production", TURNSTILE_REQUIRED: "true" });
    delete process.env.TURNSTILE_SECRET_KEY;
    resetEnvCache();
    await expect(verifyTurnstileIfRequired("token")).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it("is a no-op when not required", async () => {
    setEnv({ TURNSTILE_REQUIRED: "false" });
    await expect(
      verifyTurnstileIfRequired(undefined),
    ).resolves.toBeUndefined();
  });
});
