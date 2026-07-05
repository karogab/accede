import { describe, expect, it } from "vitest";
import { formatNumber } from "@/lib/utils/format";

describe("formatNumber", () => {
  it("uses en-US locale for stable SSR/client output", () => {
    expect(formatNumber(10000)).toBe("10,000");
    expect(formatNumber(4812)).toBe("4,812");
  });
});
