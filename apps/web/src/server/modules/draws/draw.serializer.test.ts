import { describe, expect, it } from "vitest";
import type { DailyDraw } from "@prisma/client";
import { computeCommitHash } from "@accede/shared";
import {
  serializeAuditDrawState,
  serializeDrawAdminSafe,
  serializeDrawPublic,
  serializeDrawVerification,
} from "./draw.serializer";

function makeDraw(overrides: Partial<DailyDraw> = {}): DailyDraw {
  return {
    id: "550e8400-e29b-41d4-a716-446655440000",
    dateUtc: new Date("2026-07-06T00:00:00.000Z"),
    minNumber: 1,
    maxNumber: 1000,
    status: "committed",
    commitHash: "a".repeat(64),
    secretNumber: 42,
    salt: "b".repeat(64),
    grossPrizeAmount: null,
    grossPrizeCurrency: null,
    commitPublishedAt: new Date("2026-07-05T12:00:00.000Z"),
    revealPublishedAt: null,
    winnerComputedAt: null,
    createdAt: new Date("2026-07-05T10:00:00.000Z"),
    updatedAt: new Date("2026-07-05T12:00:00.000Z"),
    ...overrides,
  };
}

function assertNoSecretLeak(value: unknown): void {
  const json = JSON.stringify(value);
  expect(json).not.toContain('"secretNumber"');
  expect(json).not.toContain('"secret_number"');
  expect(json).not.toContain('"salt"');
}

describe("draw.serializer no-secret-leak", () => {
  it("serializeDrawPublic never includes secretNumber or salt before reveal", () => {
    const draw = makeDraw({ status: "committed" });
    const serialized = serializeDrawPublic(draw, new Date().toISOString());
    assertNoSecretLeak(serialized);
    expect(serialized.commitHash).toBeTruthy();
  });

  it("serializeDrawAdminSafe never includes secretNumber or salt", () => {
    const draw = makeDraw({ status: "committed" });
    assertNoSecretLeak(serializeDrawAdminSafe(draw));
  });

  it("serializeAuditDrawState never includes secretNumber or salt", () => {
    const draw = makeDraw({ status: "committed" });
    assertNoSecretLeak(serializeAuditDrawState(draw));
  });

  it("serializeDrawPublic includes secrets only after reveal", () => {
    const draw = makeDraw({ status: "revealed" });
    const serialized = serializeDrawPublic(draw, new Date().toISOString());
    expect(serialized.secretNumber).toBe(42);
    expect(serialized.salt).toBe("b".repeat(64));
  });

  it("serializeDrawVerification returns valid hash match when revealed", () => {
    const drawId = "550e8400-e29b-41d4-a716-446655440000";
    const salt = "b".repeat(64);
    const secretNumber = 42;
    const commitHash = computeCommitHash({
      drawId,
      dateUtc: "2026-07-06",
      minNumber: 1,
      maxNumber: 1000,
      secretNumber,
      salt,
    });

    const draw = makeDraw({
      id: drawId,
      status: "revealed",
      secretNumber,
      salt,
      commitHash,
      revealPublishedAt: new Date("2026-07-07T00:00:30.000Z"),
    });
    const verification = serializeDrawVerification(draw);
    expect(verification.valid).toBe(true);
    expect(verification.recomputedHash).toBe(commitHash);
  });
});
