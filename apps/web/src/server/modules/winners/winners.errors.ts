import { AppError, ERROR_CODES } from "@accede/shared";

export function resultNotAvailableError(): AppError {
  return new AppError(
    ERROR_CODES.RESULT_NOT_AVAILABLE,
    "Result is not available for this draw",
    404,
  );
}

export function resultNotComputedError(): AppError {
  return new AppError(
    ERROR_CODES.RESULT_NOT_COMPUTED,
    "Winners have not been computed for this draw yet",
    404,
  );
}

export function winnerComputeDrawNotFoundError(): AppError {
  return new AppError(
    ERROR_CODES.WINNER_COMPUTE_DRAW_NOT_FOUND,
    "Draw not found for winner computation",
    404,
  );
}

export function winnerComputeDrawNotRevealedError(): AppError {
  return new AppError(
    ERROR_CODES.WINNER_COMPUTE_DRAW_NOT_REVEALED,
    "Draw must be revealed before computing winners",
    409,
  );
}

export function winnerComputeAlreadyDoneError(): AppError {
  return new AppError(
    ERROR_CODES.WINNER_COMPUTE_ALREADY_DONE,
    "Winners have already been computed for this draw",
    409,
  );
}

export function winnerComputeFailedError(): AppError {
  return new AppError(
    ERROR_CODES.WINNER_COMPUTE_FAILED,
    "Winner computation failed",
    500,
  );
}

export function winnerNotFoundError(): AppError {
  return new AppError(ERROR_CODES.WINNER_NOT_FOUND, "Winner not found", 404);
}

export function rankingNotAvailableError(): AppError {
  return new AppError(
    ERROR_CODES.RANKING_NOT_AVAILABLE,
    "Ranking is not available for this draw",
    403,
  );
}

export function hashVerificationFailedError(): AppError {
  return new AppError(
    ERROR_CODES.HASH_VERIFICATION_FAILED,
    "Commit hash verification failed",
    500,
  );
}
