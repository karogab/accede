export const SPONSOR_CAMPAIGN_MEDIA_TYPES = ["video", "image"] as const;
export type SponsorCampaignMediaType =
  (typeof SPONSOR_CAMPAIGN_MEDIA_TYPES)[number];

export const SPONSOR_CAMPAIGN_COMPLETION_RULES = [
  "full_duration",
  "min_watch_time",
  "skip_after_threshold",
] as const;
export type SponsorCampaignCompletionRule =
  (typeof SPONSOR_CAMPAIGN_COMPLETION_RULES)[number];

export const SPONSOR_CAMPAIGN_STATUSES = [
  "draft",
  "pending_payment",
  "scheduled",
  "live",
  "paused",
  "ended",
  "cancelled",
] as const;
export type SponsorCampaignStatus =
  (typeof SPONSOR_CAMPAIGN_STATUSES)[number];

export const AD_VIEW_SESSION_STATUSES = [
  "started",
  "completed",
  "invalid",
  "expired",
] as const;
export type AdViewSessionStatus =
  (typeof AD_VIEW_SESSION_STATUSES)[number];

export const SPONSOR_ERROR_CODES = {
  SPONSOR_CAMPAIGN_NOT_FOUND: "SPONSOR_CAMPAIGN_NOT_FOUND",
  SPONSOR_CAMPAIGN_NOT_AVAILABLE: "SPONSOR_CAMPAIGN_NOT_AVAILABLE",
  SPONSOR_CAMPAIGN_NOT_PREPAID: "SPONSOR_CAMPAIGN_NOT_PREPAID",
  SPONSOR_SESSION_NOT_FOUND: "SPONSOR_SESSION_NOT_FOUND",
  SPONSOR_SESSION_NOT_OWNED: "SPONSOR_SESSION_NOT_OWNED",
  SPONSOR_SESSION_INVALID_STATE: "SPONSOR_SESSION_INVALID_STATE",
  SPONSOR_SESSION_ALREADY_COMPLETED: "SPONSOR_SESSION_ALREADY_COMPLETED",
  SPONSOR_SESSION_EXPIRED: "SPONSOR_SESSION_EXPIRED",
  SPONSOR_COMPLETION_TOO_FAST: "SPONSOR_COMPLETION_TOO_FAST",
  SPONSOR_TOKEN_ALREADY_EXISTS: "SPONSOR_TOKEN_ALREADY_EXISTS",
  SPONSOR_AD_NOT_ALLOWED: "SPONSOR_AD_NOT_ALLOWED",
  SPONSOR_NO_ACTIVE_DRAW: "SPONSOR_NO_ACTIVE_DRAW",
  SPONSOR_NO_LIVE_CAMPAIGN: "SPONSOR_NO_LIVE_CAMPAIGN",
  SPONSOR_INVALID_COMPLETION_RULE: "SPONSOR_INVALID_COMPLETION_RULE",
} as const;

export type SponsorErrorCode =
  (typeof SPONSOR_ERROR_CODES)[keyof typeof SPONSOR_ERROR_CODES];

export const SPONSOR_SESSION_EXPIRY_MS = 30 * 60 * 1000;

export const SPONSOR_COMPLETION_TOLERANCE_MS = 500;

export const SPONSOR_ANALYTICS_EVENTS = {
  SESSION_STARTED: "sponsor.session_started",
  HEARTBEAT: "sponsor.heartbeat",
  COMPLETED: "sponsor.completed",
  INVALID: "sponsor.invalid",
  TOKEN_MINTED: "sponsor.token_minted",
  CLICK: "sponsor.click",
} as const;
