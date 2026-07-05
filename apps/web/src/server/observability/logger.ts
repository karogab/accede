import { getSentryDsn } from "../config/env";

type LogLevel = "info" | "warn" | "error";

export interface LogFields {
  requestId?: string;
  [key: string]: unknown;
}

/**
 * Minimal structured (JSON line) logger. Vendor-agnostic: if SENTRY_DSN is set
 * we note it, but we never require an external SDK. NEVER pass secrets or PII in
 * `fields` — logs are treated as lower-trust than the database.
 */
function emit(level: LogLevel, message: string, fields?: LogFields): void {
  const payload = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...fields,
  };
  const line = JSON.stringify(payload);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  info: (message: string, fields?: LogFields) => emit("info", message, fields),
  warn: (message: string, fields?: LogFields) => emit("warn", message, fields),
  error: (message: string, fields?: LogFields) => emit("error", message, fields),
};

/**
 * Records an unexpected exception with correlation id. Logs a redacted summary
 * (name/message/stack) and flags whether an external sink (Sentry) is
 * configured, without shipping payloads to a vendor in MVP.
 */
export function captureException(error: unknown, fields?: LogFields): void {
  const normalized =
    error instanceof Error
      ? { errorName: error.name, errorMessage: error.message, stack: error.stack }
      : { errorMessage: String(error) };

  logger.error("unhandled_exception", {
    ...fields,
    ...normalized,
    sentryConfigured: Boolean(getSentryDsn()),
  });
}
