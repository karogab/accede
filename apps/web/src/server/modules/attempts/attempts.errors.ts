import { AppError, ERROR_CODES } from "@accede/shared";

export function noActiveDrawError(): AppError {
  return new AppError(
    ERROR_CODES.NO_ACTIVE_DRAW,
    "No active draw is available",
    404,
  );
}

export function attemptTokenNotFoundError(): AppError {
  return new AppError(
    ERROR_CODES.ATTEMPT_TOKEN_NOT_FOUND,
    "Attempt token not found",
    404,
  );
}

export function tokenAlreadyConsumedError(): AppError {
  return new AppError(
    ERROR_CODES.TOKEN_ALREADY_CONSUMED,
    "Attempt token has already been consumed",
    409,
  );
}

export function tokenRevokedError(): AppError {
  return new AppError(
    ERROR_CODES.TOKEN_REVOKED,
    "Attempt token has been revoked",
    403,
  );
}

export function tokenExpiredError(): AppError {
  return new AppError(
    ERROR_CODES.TOKEN_EXPIRED,
    "Attempt token has expired",
    403,
  );
}

export function tokenDrawMismatchError(): AppError {
  return new AppError(
    ERROR_CODES.TOKEN_DRAW_MISMATCH,
    "Attempt token does not belong to the active draw",
    409,
  );
}

export function tokenUserMismatchError(): AppError {
  return new AppError(
    ERROR_CODES.TOKEN_USER_MISMATCH,
    "Attempt token does not belong to the current user",
    403,
  );
}
