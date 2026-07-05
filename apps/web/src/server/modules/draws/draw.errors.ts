import { AppError, ERROR_CODES } from "@accede/shared";
import type { DrawStatus } from "@accede/shared";
import { DRAW_STATE_TRANSITIONS } from "@accede/shared";

export function drawNotFoundError(): AppError {
  return new AppError(ERROR_CODES.DRAW_NOT_FOUND, "Draw not found", 404);
}

export function drawAlreadyExistsError(): AppError {
  return new AppError(
    ERROR_CODES.DRAW_ALREADY_EXISTS,
    "Draw already exists for this UTC date",
    409,
  );
}

export function drawInvalidStateError(message: string): AppError {
  return new AppError(ERROR_CODES.DRAW_INVALID_STATE, message, 409);
}

export function drawNotRevealedError(): AppError {
  return new AppError(
    ERROR_CODES.DRAW_NOT_REVEALED,
    "Draw has not been revealed yet",
    403,
  );
}

export function drawWindowNotStartedError(): AppError {
  return new AppError(
    ERROR_CODES.DRAW_WINDOW_NOT_STARTED,
    "Draw UTC window has not started",
    409,
  );
}

export function drawWindowNotEndedError(): AppError {
  return new AppError(
    ERROR_CODES.DRAW_WINDOW_NOT_ENDED,
    "Draw UTC window has not ended",
    409,
  );
}

export function hashVerificationFailedError(): AppError {
  return new AppError(
    ERROR_CODES.HASH_VERIFICATION_FAILED,
    "Commit hash verification failed",
    500,
  );
}

export function cronUnauthorizedError(): AppError {
  return new AppError(ERROR_CODES.CRON_UNAUTHORIZED, "Unauthorized", 401);
}

export function assertTransitionAllowed(
  from: DrawStatus,
  to: DrawStatus,
): void {
  const allowed = DRAW_STATE_TRANSITIONS[from];
  if (!allowed.includes(to)) {
    throw drawInvalidStateError(
      `Invalid draw state transition: ${from} -> ${to}`,
    );
  }
}
