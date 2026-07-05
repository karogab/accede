import { describe, expect, it } from "vitest";
import { getBlockedTitle } from "@/lib/utils/errors";

describe("eligibility blocked messages", () => {
  it("returns stable title for jurisdiction block", () => {
    expect(getBlockedTitle("ELIGIBILITY_JURISDICTION_NOT_SUPPORTED")).toBe(
      "Region not supported",
    );
  });

  it("returns stable title for age block", () => {
    expect(getBlockedTitle("ELIGIBILITY_AGE_BLOCKED")).toBe(
      "Age requirement not met",
    );
  });

  it("falls back for unknown codes", () => {
    expect(getBlockedTitle("UNKNOWN_CODE")).toBe("Action unavailable");
  });
});
