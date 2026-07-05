import { describe, expect, it } from "vitest";
import {
  assertNoSecretLeak,
  hasSecretFields,
  isDrawRevealed,
  stripUnrevealedSecrets,
} from "@/lib/safety/draw";
import type { PublicDraw } from "@/lib/api/types";

const baseDraw: PublicDraw = {
  id: "draw-1",
  dateUtc: "2026-07-05",
  minNumber: 1,
  maxNumber: 10000,
  status: "active",
  commitHash: "abc123",
  commitPublishedAt: "2026-07-05T00:00:00.000Z",
  revealPublishedAt: null,
  grossPrizeAmount: "100.00",
  grossPrizeCurrency: "USD",
  serverTime: "2026-07-05T12:00:00.000Z",
};

describe("draw safety helpers", () => {
  it("strips secret fields from unrevealed draw", () => {
    const leaked: PublicDraw = {
      ...baseDraw,
      secretNumber: 42,
      salt: "deadbeef",
    };
    const safe = stripUnrevealedSecrets(leaked);
    expect(safe.secretNumber).toBeUndefined();
    expect(safe.salt).toBeUndefined();
    expect(safe.commitHash).toBe("abc123");
  });

  it("preserves secrets on revealed draw", () => {
    const revealed: PublicDraw = {
      ...baseDraw,
      status: "revealed",
      secretNumber: 42,
      salt: "deadbeef",
    };
    const safe = stripUnrevealedSecrets(revealed);
    expect(safe.secretNumber).toBe(42);
    expect(safe.salt).toBe("deadbeef");
  });

  it("assertNoSecretLeak throws for unrevealed secrets", () => {
    expect(() =>
      assertNoSecretLeak({ ...baseDraw, secretNumber: 1 }),
    ).toThrow();
  });

  it("isDrawRevealed identifies revealed status", () => {
    expect(isDrawRevealed(baseDraw)).toBe(false);
    expect(isDrawRevealed({ ...baseDraw, status: "revealed" })).toBe(true);
  });

  it("hasSecretFields detects optional secret keys", () => {
    expect(hasSecretFields(baseDraw)).toBe(false);
    expect(hasSecretFields({ ...baseDraw, salt: "x" })).toBe(true);
  });
});
