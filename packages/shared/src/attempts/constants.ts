export const ATTEMPT_TOKEN_SOURCES = ["free", "sponsor_ad"] as const;

export type AttemptTokenSource = (typeof ATTEMPT_TOKEN_SOURCES)[number];

export const ATTEMPT_TOKEN_STATUSES = [
  "issued",
  "consumed",
  "revoked",
  "expired",
] as const;

export type AttemptTokenStatus = (typeof ATTEMPT_TOKEN_STATUSES)[number];

export const ATTEMPT_ERROR_CODES = {
  NO_ACTIVE_DRAW: "NO_ACTIVE_DRAW",
  ATTEMPT_TOKEN_NOT_FOUND: "ATTEMPT_TOKEN_NOT_FOUND",
  TOKEN_ALREADY_EXISTS: "TOKEN_ALREADY_EXISTS",
  TOKEN_ALREADY_CONSUMED: "TOKEN_ALREADY_CONSUMED",
  TOKEN_REVOKED: "TOKEN_REVOKED",
  TOKEN_EXPIRED: "TOKEN_EXPIRED",
  TOKEN_DRAW_MISMATCH: "TOKEN_DRAW_MISMATCH",
  TOKEN_USER_MISMATCH: "TOKEN_USER_MISMATCH",
} as const;

export type AttemptErrorCode =
  (typeof ATTEMPT_ERROR_CODES)[keyof typeof ATTEMPT_ERROR_CODES];

export const IDEMPOTENCY_SCOPES = {
  GUESS_SUBMIT: "guess_submit",
} as const;
