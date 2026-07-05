import { describe, expect, it } from "vitest";
import { calculateAgeUtc, isAgeEligible, parseDateOfBirth } from "./age";

describe("eligibility age (UTC)", () => {
  it("allows adult at 18+ default boundary", () => {
    const now = new Date("2026-07-05T12:00:00.000Z");
    const dob = parseDateOfBirth("2008-07-05");
    expect(calculateAgeUtc(dob, now)).toBe(18);
    expect(isAgeEligible(dob, 18, now)).toBe(true);
  });

  it("blocks under 18 on exact day before birthday", () => {
    const now = new Date("2026-07-04T23:59:59.999Z");
    const dob = parseDateOfBirth("2008-07-05");
    expect(isAgeEligible(dob, 18, now)).toBe(false);
  });

  it("blocks 18/20 when jurisdiction requires 21+", () => {
    const now = new Date("2026-07-05T12:00:00.000Z");
    const dob20 = parseDateOfBirth("2006-07-05");
    expect(isAgeEligible(dob20, 21, now)).toBe(false);
    const dob21 = parseDateOfBirth("2005-07-05");
    expect(isAgeEligible(dob21, 21, now)).toBe(true);
  });
});
