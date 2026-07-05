import { describe, expect, it } from "vitest";
import { serializeGuessUser } from "./guesses.serializer";

describe("guesses.serializer", () => {
  const baseGuess = {
    id: "550e8400-e29b-41d4-a716-446655440001",
    drawId: "550e8400-e29b-41d4-a716-446655440002",
    userId: "550e8400-e29b-41d4-a716-446655440003",
    attemptTokenId: "550e8400-e29b-41d4-a716-446655440004",
    guessNumber: 5000,
    submittedAt: new Date("2026-07-05T12:00:00.000Z"),
    absoluteDelta: null,
    rank: null,
    isValid: true,
    invalidReason: null,
    createdAt: new Date("2026-07-05T12:00:00.000Z"),
    updatedAt: new Date("2026-07-05T12:00:00.000Z"),
  };

  const draw = {
    id: baseGuess.drawId,
    dateUtc: new Date("2026-07-05T00:00:00.000Z"),
    minNumber: 1,
    maxNumber: 10000,
    status: "active" as const,
    commitHash: "abc",
    secretNumber: 4242,
    salt: "secret-salt",
    grossPrizeAmount: null,
    grossPrizeCurrency: null,
    commitPublishedAt: null,
    revealPublishedAt: null,
    winnerComputedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it("serializeGuessUser excludes secrets delta and rank", () => {
    const serialized = serializeGuessUser(baseGuess, "free", draw);
    expect(serialized.guessNumber).toBe(5000);
    expect(serialized.status).toBe("valid");
    expect(serialized.tokenSource).toBe("free");
    expect(serialized.draw).toEqual({
      dateUtc: "2026-07-05",
      minNumber: 1,
      maxNumber: 10000,
      status: "active",
    });
    expect(serialized).not.toHaveProperty("absoluteDelta");
    expect(serialized).not.toHaveProperty("rank");
    expect(JSON.stringify(serialized)).not.toContain("secret-salt");
    expect(JSON.stringify(serialized)).not.toContain("4242");
  });
});
