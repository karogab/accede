import { describe, expect, it } from "vitest";
import {
  formatDateUtc,
  getCurrentUtcDateString,
  getDrawWindowEnd,
  getDrawWindowStart,
  hasDrawWindowEnded,
  hasDrawWindowStarted,
  parseDateUtc,
} from "./draw-time";

describe("draw-time", () => {
  it("parses strict YYYY-MM-DD", () => {
    expect(formatDateUtc(parseDateUtc("2026-07-06"))).toBe("2026-07-06");
  });

  it("rejects invalid calendar dates", () => {
    expect(() => parseDateUtc("2026-02-30")).toThrow();
    expect(() => parseDateUtc("06-07-2026")).toThrow();
  });

  it("uses UTC draw window boundaries", () => {
    expect(getDrawWindowStart("2026-07-06").toISOString()).toBe(
      "2026-07-06T00:00:00.000Z",
    );
    expect(getDrawWindowEnd("2026-07-06").toISOString()).toBe(
      "2026-07-06T23:59:59.999Z",
    );
  });

  it("resolves current UTC date independently of local timezone intent", () => {
    const now = new Date("2026-07-06T15:00:00.000Z");
    expect(getCurrentUtcDateString(now)).toBe("2026-07-06");
  });

  it("detects window start and end using server UTC time", () => {
    expect(
      hasDrawWindowStarted("2026-07-06", new Date("2026-07-06T00:00:00.000Z")),
    ).toBe(true);
    expect(
      hasDrawWindowStarted("2026-07-06", new Date("2026-07-05T23:59:59.999Z")),
    ).toBe(false);
    expect(
      hasDrawWindowEnded("2026-07-06", new Date("2026-07-06T23:59:59.999Z")),
    ).toBe(false);
    expect(
      hasDrawWindowEnded("2026-07-06", new Date("2026-07-07T00:00:00.000Z")),
    ).toBe(true);
  });
});
