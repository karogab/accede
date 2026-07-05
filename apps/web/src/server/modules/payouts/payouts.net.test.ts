import { describe, expect, it } from "vitest";
import { computeNetPayout } from "./payouts.net";

describe("computeNetPayout", () => {
  it("subtracts all deductions from gross", () => {
    const result = computeNetPayout({
      grossAmount: "100.00",
      taxWithholding: "10.00",
      fees: "5.00",
      conversionCost: "2.50",
      otherDeductions: "2.50",
      minimumThreshold: "1.00",
    });
    expect(result.net.toString()).toBe("80");
    expect(result.isPayable).toBe(true);
    expect(result.belowThreshold).toBe(false);
    expect(result.zeroOrNegative).toBe(false);
  });

  it("flags zero or negative net as not payable", () => {
    const result = computeNetPayout({
      grossAmount: "50.00",
      taxWithholding: "50.00",
      minimumThreshold: "1.00",
    });
    expect(result.net.toString()).toBe("0");
    expect(result.zeroOrNegative).toBe(true);
    expect(result.isPayable).toBe(false);
  });

  it("flags negative net", () => {
    const result = computeNetPayout({
      grossAmount: "10.00",
      fees: "25.00",
    });
    expect(result.net.toString()).toBe("-15");
    expect(result.zeroOrNegative).toBe(true);
    expect(result.isPayable).toBe(false);
  });

  it("flags net below the minimum threshold", () => {
    const result = computeNetPayout({
      grossAmount: "10.00",
      fees: "9.50",
      minimumThreshold: "1.00",
    });
    expect(result.net.toString()).toBe("0.5");
    expect(result.belowThreshold).toBe(true);
    expect(result.isPayable).toBe(false);
  });

  it("treats a null threshold as no threshold check", () => {
    const result = computeNetPayout({
      grossAmount: "0.50",
      minimumThreshold: null,
    });
    expect(result.belowThreshold).toBe(false);
    expect(result.isPayable).toBe(true);
  });

  it("handles null gross amount as zero", () => {
    const result = computeNetPayout({ grossAmount: null });
    expect(result.net.toString()).toBe("0");
    expect(result.zeroOrNegative).toBe(true);
    expect(result.isPayable).toBe(false);
  });
});
