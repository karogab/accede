import { AppError, ERROR_CODES } from "@accede/shared";

export function payoutNotFoundError(): AppError {
  return new AppError(ERROR_CODES.PAYOUT_NOT_FOUND, "Payout request not found.", 404);
}

export function payoutInvalidStateError(message: string): AppError {
  return new AppError(ERROR_CODES.PAYOUT_INVALID_STATE, message, 409);
}

export function payoutAlreadyExistsError(): AppError {
  return new AppError(
    ERROR_CODES.PAYOUT_ALREADY_EXISTS,
    "A payout request already exists for this winner.",
    409,
  );
}

export function payoutNetBelowThresholdError(): AppError {
  return new AppError(
    ERROR_CODES.PAYOUT_NET_BELOW_THRESHOLD,
    "Net payout is below the minimum threshold and cannot be approved.",
    409,
  );
}

export function payoutNotApprovedError(): AppError {
  return new AppError(
    ERROR_CODES.PAYOUT_NOT_APPROVED,
    "Payout must be approved before it can be marked as paid.",
    409,
  );
}

export function payoutReferenceRequiredError(): AppError {
  return new AppError(
    ERROR_CODES.PAYOUT_REFERENCE_REQUIRED,
    "A payment reference is required to mark a payout as paid.",
    400,
  );
}

export function payoutNotOwnedError(): AppError {
  return new AppError(
    ERROR_CODES.PAYOUT_NOT_OWNED,
    "This payout does not belong to the current user.",
    403,
  );
}

export function winnerAlreadyFinalizedError(): AppError {
  return new AppError(
    ERROR_CODES.WINNER_ALREADY_FINALIZED,
    "Winner is already finalized and cannot transition.",
    409,
  );
}
