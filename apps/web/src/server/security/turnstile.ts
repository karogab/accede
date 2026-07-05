import {
  getTurnstileSecretKey,
  isTurnstileRequired,
} from "../config/env";
import { validationError } from "../api/errors";

interface TurnstileVerifyResponse {
  success: boolean;
  "error-codes"?: string[];
}

export async function verifyTurnstileIfRequired(
  turnstileToken: string | null | undefined,
): Promise<void> {
  if (!isTurnstileRequired()) {
    return;
  }

  const secret = getTurnstileSecretKey();
  if (!secret) {
    throw validationError(
      "Turnstile verification is required but TURNSTILE_SECRET_KEY is not configured",
    );
  }

  if (!turnstileToken) {
    throw validationError("Turnstile token is required");
  }

  const body = new URLSearchParams({
    secret,
    response: turnstileToken,
  });

  const response = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    },
  );

  if (!response.ok) {
    throw validationError("Turnstile verification failed");
  }

  const result = (await response.json()) as TurnstileVerifyResponse;
  if (!result.success) {
    throw validationError("Turnstile verification failed", {
      errorCodes: result["error-codes"] ?? [],
    });
  }
}
