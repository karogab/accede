import type { SponsorCampaign } from "@prisma/client";
import {
  SPONSOR_COMPLETION_TOLERANCE_MS,
} from "@accede/shared";
import { sponsorInvalidCompletionRuleError } from "./sponsor.errors";

export function requiredWatchMs(
  campaign: Pick<
    SponsorCampaign,
    | "completionRule"
    | "durationSeconds"
    | "skippable"
    | "skippableAfterSeconds"
  >,
  skipUsed: boolean,
): number {
  const durationMs = campaign.durationSeconds * 1000;

  switch (campaign.completionRule) {
    case "full_duration":
      return durationMs;
    case "min_watch_time":
      return durationMs;
    case "skip_after_threshold":
      if (skipUsed) {
        if (!campaign.skippable || !campaign.skippableAfterSeconds) {
          return durationMs;
        }
        return campaign.skippableAfterSeconds * 1000;
      }
      return durationMs;
    default:
      throw sponsorInvalidCompletionRuleError();
  }
}

export function validateAdCompletion(
  campaign: Pick<
    SponsorCampaign,
    | "completionRule"
    | "durationSeconds"
    | "skippable"
    | "skippableAfterSeconds"
  >,
  elapsedMs: number,
  skipUsed: boolean,
): boolean {
  const requiredMs = requiredWatchMs(campaign, skipUsed);
  return elapsedMs + SPONSOR_COMPLETION_TOLERANCE_MS >= requiredMs;
}
