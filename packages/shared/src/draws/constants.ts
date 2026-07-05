export const DRAW_STATUSES = [
  "scheduled",
  "committed",
  "active",
  "closed",
  "revealed",
] as const;

export type DrawStatus = (typeof DRAW_STATUSES)[number];

export const DRAW_ERROR_CODES = {
  DRAW_NOT_FOUND: "DRAW_NOT_FOUND",
  DRAW_ALREADY_EXISTS: "DRAW_ALREADY_EXISTS",
  DRAW_INVALID_STATE: "DRAW_INVALID_STATE",
  DRAW_NOT_REVEALED: "DRAW_NOT_REVEALED",
  DRAW_ALREADY_REVEALED: "DRAW_ALREADY_REVEALED",
  DRAW_WINDOW_NOT_STARTED: "DRAW_WINDOW_NOT_STARTED",
  DRAW_WINDOW_NOT_ENDED: "DRAW_WINDOW_NOT_ENDED",
  HASH_VERIFICATION_FAILED: "HASH_VERIFICATION_FAILED",
  CRON_UNAUTHORIZED: "CRON_UNAUTHORIZED",
} as const;

export type DrawErrorCode =
  (typeof DRAW_ERROR_CODES)[keyof typeof DRAW_ERROR_CODES];

export const COMMIT_REVEAL_VERSION = "v1";

export const DEFAULT_MIN_NUMBER = 1;
export const DEFAULT_MAX_NUMBER = 1_000_000;
export const MAX_RANGE_SPAN = 1_000_000;
export const SALT_BYTES = 32;

export const DRAW_STATE_TRANSITIONS: Record<
  DrawStatus,
  readonly DrawStatus[]
> = {
  scheduled: ["committed"],
  committed: ["active"],
  active: ["closed"],
  closed: ["revealed"],
  revealed: [],
};
