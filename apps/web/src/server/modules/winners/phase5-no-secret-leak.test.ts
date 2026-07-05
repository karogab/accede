import { describe, expect, it } from "vitest";
import type { DailyDraw, Guess, Winner } from "@prisma/client";
import { computeCommitHash } from "@accede/shared";
import {
  serializePublicResult,
  serializeUserResult,
  serializeWinnerAdmin,
  serializeWinnerSummary,
} from "./winners.serializer";

describe("phase5 no-secret-leak serializers", () => {
  const drawId = "draw-1";
  const dateUtc = "2026-07-05";
  const secretNumber = 5000;
  const salt = "salt-value";
  const commitHash = computeCommitHash({
    drawId,
    dateUtc,
    minNumber: 1,
    maxNumber: 10000,
    secretNumber,
    salt,
  });

  const draw: DailyDraw = {
    id: drawId,
    dateUtc: new Date("2026-07-05T00:00:00.000Z"),
    minNumber: 1,
    maxNumber: 10000,
    status: "revealed",
    commitHash,
    secretNumber,
    salt,
    grossPrizeAmount: null,
    grossPrizeCurrency: null,
    commitPublishedAt: new Date(),
    revealPublishedAt: new Date(),
    winnerComputedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const guess: Guess = {
    id: "guess-1",
    drawId: draw.id,
    userId: "user-1",
    attemptTokenId: "token-1",
    guessNumber: 5000,
    submittedAt: new Date("2026-07-05T12:00:00.000Z"),
    absoluteDelta: 0,
    rank: 1,
    isValid: true,
    invalidReason: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const winner: Winner = {
    id: "winner-1",
    drawId: draw.id,
    guessId: guess.id,
    userId: guess.userId,
    rank: 1,
    absoluteDelta: 0,
    grossShareAmount: null,
    grossShareCurrency: null,
    status: "pending_review",
    notifiedAt: null,
    responseDeadlineAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it("public winner summary does not expose email or full leaderboard", () => {
    const summary = serializeWinnerSummary({
      rankedWinners: [
        {
          userId: "user-1",
          guessNumber: 5000,
          absoluteDelta: 0,
          submittedAt: guess.submittedAt,
          displayName: "Alice",
        },
      ],
    });
    const json = JSON.stringify(summary);
    expect(json).not.toContain("@");
    expect(json).not.toContain("Alice");
    expect(summary.maskedWinnerLabels[0]).toMatch(/^A\*+/);
  });

  it("public result includes verification but no other users guesses", () => {
    const payload = serializePublicResult({
      draw,
      winners: [{ ...winner, guess, user: { profile: null } }],
      userGuesses: [serializeUserResult(guess, "free")],
    });
    const json = JSON.stringify(payload);
    expect(payload.verification.valid).toBe(true);
    expect(payload.currentUserResult).toHaveLength(1);
    expect(json).not.toContain("leaderboard");
    expect(json).not.toContain("@");
  });

  it("admin winner serializer excludes draw salt from unrelated fields", () => {
    const json = JSON.stringify(serializeWinnerAdmin(winner));
    expect(json).not.toContain("salt-value");
  });
});
