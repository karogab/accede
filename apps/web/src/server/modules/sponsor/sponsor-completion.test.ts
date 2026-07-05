import { describe, expect, it } from "vitest";
import {
  requiredWatchMs,
  validateAdCompletion,
} from "./sponsor-completion";

const baseCampaign = {
  durationSeconds: 10,
  skippable: true,
  skippableAfterSeconds: 5,
  completionRule: "full_duration" as const,
};

describe("sponsor completion validation", () => {
  it("full_duration requires full watch time", () => {
    expect(requiredWatchMs(baseCampaign, false)).toBe(10_000);
    expect(validateAdCompletion(baseCampaign, 9_000, false)).toBe(false);
    expect(validateAdCompletion(baseCampaign, 10_000, false)).toBe(true);
  });

  it("skip_after_threshold with skip uses skippable threshold", () => {
    const campaign = {
      ...baseCampaign,
      completionRule: "skip_after_threshold" as const,
    };
    expect(requiredWatchMs(campaign, true)).toBe(5_000);
    expect(validateAdCompletion(campaign, 4_000, true)).toBe(false);
    expect(validateAdCompletion(campaign, 5_000, true)).toBe(true);
  });

  it("skip_after_threshold without skip requires full duration", () => {
    const campaign = {
      ...baseCampaign,
      completionRule: "skip_after_threshold" as const,
    };
    expect(requiredWatchMs(campaign, false)).toBe(10_000);
    expect(validateAdCompletion(campaign, 5_000, false)).toBe(false);
  });
});
