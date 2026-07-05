import { AppError, ERROR_CODES } from "@accede/shared";

export function sponsorCampaignNotFoundError(): AppError {
  return new AppError(
    ERROR_CODES.SPONSOR_CAMPAIGN_NOT_FOUND,
    "Sponsor campaign not found",
    404,
  );
}

export function sponsorCampaignNotAvailableError(): AppError {
  return new AppError(
    ERROR_CODES.SPONSOR_CAMPAIGN_NOT_AVAILABLE,
    "Sponsor campaign is not available",
    403,
  );
}

export function sponsorCampaignNotPrepaidError(): AppError {
  return new AppError(
    ERROR_CODES.SPONSOR_CAMPAIGN_NOT_PREPAID,
    "Sponsor campaign prepayment is required before going live",
    409,
  );
}

export function sponsorSessionNotFoundError(): AppError {
  return new AppError(
    ERROR_CODES.SPONSOR_SESSION_NOT_FOUND,
    "Sponsor ad session not found",
    404,
  );
}

export function sponsorSessionNotOwnedError(): AppError {
  return new AppError(
    ERROR_CODES.SPONSOR_SESSION_NOT_OWNED,
    "Sponsor ad session does not belong to you",
    403,
  );
}

export function sponsorSessionInvalidStateError(): AppError {
  return new AppError(
    ERROR_CODES.SPONSOR_SESSION_INVALID_STATE,
    "Sponsor ad session is not in a valid state for this action",
    409,
  );
}

export function sponsorSessionAlreadyCompletedError(): AppError {
  return new AppError(
    ERROR_CODES.SPONSOR_SESSION_ALREADY_COMPLETED,
    "Sponsor ad session is already completed",
    409,
  );
}

export function sponsorSessionExpiredError(): AppError {
  return new AppError(
    ERROR_CODES.SPONSOR_SESSION_EXPIRED,
    "Sponsor ad session has expired",
    410,
  );
}

export function sponsorCompletionTooFastError(): AppError {
  return new AppError(
    ERROR_CODES.SPONSOR_COMPLETION_TOO_FAST,
    "Ad view completion requirements were not met",
    422,
  );
}

export function sponsorTokenAlreadyExistsError(): AppError {
  return new AppError(
    ERROR_CODES.SPONSOR_TOKEN_ALREADY_EXISTS,
    "Sponsor attempt token already exists for this draw",
    409,
  );
}

export function sponsorAdNotAllowedError(): AppError {
  return new AppError(
    ERROR_CODES.SPONSOR_AD_NOT_ALLOWED,
    "Sponsor ad participation is not allowed in your region",
    403,
  );
}

export function sponsorNoActiveDrawError(): AppError {
  return new AppError(
    ERROR_CODES.SPONSOR_NO_ACTIVE_DRAW,
    "No active draw is available for sponsor ad participation",
    404,
  );
}

export function sponsorNoLiveCampaignError(): AppError {
  return new AppError(
    ERROR_CODES.SPONSOR_NO_LIVE_CAMPAIGN,
    "No live sponsor campaign is available",
    404,
  );
}

export function sponsorInvalidCompletionRuleError(): AppError {
  return new AppError(
    ERROR_CODES.SPONSOR_INVALID_COMPLETION_RULE,
    "Invalid sponsor campaign completion rule",
    500,
  );
}
