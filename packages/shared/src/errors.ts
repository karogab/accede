import { ERROR_CODES, type ErrorCode } from "./constants";

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly statusCode: number;
  readonly details?: Record<string, unknown>;

  constructor(
    code: ErrorCode,
    message: string,
    statusCode: number,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function validationError(
  message: string,
  details?: Record<string, unknown>,
): AppError {
  return new AppError(ERROR_CODES.VALIDATION_ERROR, message, 400, details);
}

export function unauthorizedError(message = "Unauthorized"): AppError {
  return new AppError(ERROR_CODES.UNAUTHORIZED, message, 401);
}

export function authRequiredError(message = "Authentication required"): AppError {
  return new AppError(ERROR_CODES.AUTH_REQUIRED, message, 401);
}

export function forbiddenError(message = "Forbidden"): AppError {
  return new AppError(ERROR_CODES.FORBIDDEN, message, 403);
}

export function notFoundError(message = "Not found"): AppError {
  return new AppError(ERROR_CODES.NOT_FOUND, message, 404);
}

export function conflictError(message: string): AppError {
  return new AppError(ERROR_CODES.CONFLICT, message, 409);
}

export function serviceUnavailableError(message: string): AppError {
  return new AppError(ERROR_CODES.SERVICE_UNAVAILABLE, message, 503);
}

export function serviceNotConfiguredError(message: string): AppError {
  return new AppError(ERROR_CODES.SERVICE_NOT_CONFIGURED, message, 503);
}

export function rateLimitedError(
  message = "Too many requests",
  details?: Record<string, unknown>,
): AppError {
  return new AppError(ERROR_CODES.RATE_LIMITED, message, 429, details);
}

export function internalError(message = "Internal server error"): AppError {
  return new AppError(ERROR_CODES.INTERNAL_ERROR, message, 500);
}

export { ERROR_CODES, type ErrorCode };
