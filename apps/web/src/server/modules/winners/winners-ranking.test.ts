import { describe, expect, it } from "vitest";
import {
  computeAbsoluteDelta,
  getCoWinners,
  rankValidGuesses,
} from "./winners-ranking";

const baseGuess = (id: string, guessNumber: number, submittedAt: string) => ({
  id,
  userId: `user-${id}`,
  guessNumber,
  submittedAt: new Date(submittedAt),
  tokenSource: "free" as const,
});

describe("winners ranking", () => {
  it("exact match wins", () => {
    const ranked = rankValidGuesses(
      [
        baseGuess("a", 5000, "2026-07-05T12:00:00.000Z"),
        baseGuess("b", 4999, "2026-07-05T12:00:01.000Z"),
      ],
      5000,
    );
    expect(ranked[0]?.rank).toBe(1);
    expect(ranked[0]?.absoluteDelta).toBe(0);
  });

  it("closest guess wins when no exact match", () => {
    const ranked = rankValidGuesses(
      [
        baseGuess("a", 5010, "2026-07-05T12:00:00.000Z"),
        baseGuess("b", 5005, "2026-07-05T12:00:01.000Z"),
      ],
      5000,
    );
    expect(ranked[0]?.guessNumber).toBe(5005);
    expect(ranked[0]?.absoluteDelta).toBe(5);
  });

  it("earlier submittedAt wins for same delta", () => {
    const ranked = rankValidGuesses(
      [
        baseGuess("a", 5010, "2026-07-05T12:00:02.000Z"),
        baseGuess("b", 4990, "2026-07-05T12:00:01.000Z"),
      ],
      5000,
    );
    expect(ranked[0]?.id).toBe("b");
    expect(ranked[1]?.rank).toBe(2);
  });

  it("same guess number earlier timestamp wins", () => {
    const ranked = rankValidGuesses(
      [
        baseGuess("a", 4242, "2026-07-05T12:00:02.000Z"),
        baseGuess("b", 4242, "2026-07-05T12:00:01.000Z"),
      ],
      5000,
    );
    expect(ranked[0]?.id).toBe("b");
    expect(ranked[0]?.rank).toBe(1);
    expect(ranked[1]?.rank).toBe(2);
  });

  it("co-winners when delta and submittedAt match exactly", () => {
    const ranked = rankValidGuesses(
      [
        baseGuess("a", 5001, "2026-07-05T12:00:00.000Z"),
        baseGuess("b", 4999, "2026-07-05T12:00:00.000Z"),
      ],
      5000,
    );
    const coWinners = getCoWinners(ranked);
    expect(coWinners).toHaveLength(2);
    expect(coWinners.every((winner) => winner.rank === 1)).toBe(true);
  });

  it("computes absolute delta", () => {
    expect(computeAbsoluteDelta(4990, 5000)).toBe(10);
  });

  it("returns empty ranking for no guesses", () => {
    expect(rankValidGuesses([], 5000)).toEqual([]);
  });
});
