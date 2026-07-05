import { AppError, ERROR_CODES } from "@accede/shared";

export function guessOutOfRangeError(
  minNumber: number,
  maxNumber: number,
): AppError {
  return new AppError(
    ERROR_CODES.GUESS_OUT_OF_RANGE,
    `Guess must be between ${minNumber} and ${maxNumber}`,
    400,
    { minNumber, maxNumber },
  );
}

export function guessDrawNotActiveError(): AppError {
  return new AppError(
    ERROR_CODES.GUESS_DRAW_NOT_ACTIVE,
    "Draw is not active for guess submission",
    409,
  );
}

export function guessInvalidNumberError(): AppError {
  return new AppError(
    ERROR_CODES.GUESS_INVALID_NUMBER,
    "Guess number must be an integer",
    400,
  );
}

export function guessAlreadySubmittedError(): AppError {
  return new AppError(
    ERROR_CODES.GUESS_ALREADY_SUBMITTED,
    "A guess has already been submitted for this attempt token",
    409,
  );
}

export function idempotencyConflictError(): AppError {
  return new AppError(
    ERROR_CODES.IDEMPOTENCY_CONFLICT,
    "Idempotency key was already used with a different request",
    409,
  );
}
