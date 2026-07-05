import { describe, expect, it } from "vitest";
import { splitGrossPrizeAmongCoWinners } from "./winners-prize-split";

describe("winners prize split", () => {
  it("one winner gets full gross amount", () => {
    const shares = splitGrossPrizeAmongCoWinners("100.00", "USD", [
      { guessId: "g1", submittedAt: new Date("2026-07-05T12:00:00.000Z") },
    ]);
    expect(shares[0]?.grossShareAmount).toBe("100.00");
  });

  it("two co-winners split equally", () => {
    const shares = splitGrossPrizeAmongCoWinners("100.00", "USD", [
      { guessId: "g1", submittedAt: new Date("2026-07-05T12:00:00.000Z") },
      { guessId: "g2", submittedAt: new Date("2026-07-05T12:00:01.000Z") },
    ]);
    expect(shares.map((share) => share.grossShareAmount)).toEqual([
      "50.00",
      "50.00",
    ]);
  });

  it("assigns rounding remainder to earliest co-winner", () => {
    const shares = splitGrossPrizeAmongCoWinners("100.00", "USD", [
      { guessId: "g-late", submittedAt: new Date("2026-07-05T12:00:02.000Z") },
      { guessId: "g-early", submittedAt: new Date("2026-07-05T12:00:01.000Z") },
      { guessId: "g-mid", submittedAt: new Date("2026-07-05T12:00:01.500Z") },
    ]);
    const byGuessId = Object.fromEntries(
      shares.map((share) => [share.guessId, share.grossShareAmount]),
    );
    expect(byGuessId["g-early"]).toBe("33.34");
    expect(byGuessId["g-mid"]).toBe("33.33");
    expect(byGuessId["g-late"]).toBe("33.33");
    const totalCents = shares.reduce(
      (sum, share) => sum + Math.round(Number(share.grossShareAmount) * 100),
      0,
    );
    expect(totalCents).toBe(10000);
  });

  it("null gross prize creates null shares", () => {
    const shares = splitGrossPrizeAmongCoWinners(null, null, [
      { guessId: "g1", submittedAt: new Date("2026-07-05T12:00:00.000Z") },
    ]);
    expect(shares[0]?.grossShareAmount).toBeNull();
    expect(shares[0]?.grossShareCurrency).toBeNull();
  });
});
