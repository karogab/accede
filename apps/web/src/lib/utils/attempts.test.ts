import { describe, expect, it } from "vitest";
import { isAttemptTokenSubmittable } from "@/lib/utils/attempts";
import type { AttemptToken } from "@/lib/api/types";

const baseToken: AttemptToken = {
  id: "token-1",
  drawId: "draw-1",
  source: "free",
  status: "issued",
  issuedAt: "2026-07-05T00:00:00.000Z",
  consumedAt: null,
};

describe("isAttemptTokenSubmittable", () => {
  it("returns true for issued token without guess", () => {
    expect(isAttemptTokenSubmittable(baseToken)).toBe(true);
  });

  it("returns false for consumed token", () => {
    expect(
      isAttemptTokenSubmittable({ ...baseToken, status: "consumed" }),
    ).toBe(false);
  });

  it("returns false when guess already attached", () => {
    expect(
      isAttemptTokenSubmittable({
        ...baseToken,
        guess: {
          id: "guess-1",
          guessNumber: 5000,
          submittedAt: "2026-07-05T01:00:00.000Z",
          status: "valid",
        },
      }),
    ).toBe(false);
  });
});
