import { describe, expect, it, vi } from "vitest";
import {
  buildDevAuthHeaders,
  isDevAuthAvailable,
  readDevAuthFromStorage,
} from "@/lib/auth/dev-auth";

describe("dev auth", () => {
  it("is unavailable outside development", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(isDevAuthAvailable()).toBe(false);
    expect(buildDevAuthHeaders({ subject: "u", email: "e@x.com" })).toEqual({});
    vi.unstubAllEnvs();
  });

  it("builds headers in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(
      buildDevAuthHeaders({ subject: "user-123", email: "user@example.com" }),
    ).toEqual({
      "x-dev-auth-subject": "user-123",
      "x-dev-auth-email": "user@example.com",
    });
    vi.unstubAllEnvs();
  });

  it("readDevAuthFromStorage returns null without window", () => {
    expect(readDevAuthFromStorage()).toBeNull();
  });
});
