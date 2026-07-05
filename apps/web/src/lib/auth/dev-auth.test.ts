import { describe, expect, it, vi } from "vitest";
import {
  buildDevAuthEmail,
  buildDevAuthHeaders,
  isDevAuthAvailable,
  normalizeDevAuthCredentials,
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

  it("builds unique dev email per subject", () => {
    expect(buildDevAuthEmail("user-123")).toBe("user-123@dev.accede.local");
  });

  it("normalizes legacy example.com dev emails", () => {
    expect(
      normalizeDevAuthCredentials({
        subject: "user-123",
        email: "user@example.com",
      }).email,
    ).toBe("user-123@dev.accede.local");
  });
});
