import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { validationError } from "@/server/api/errors";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { requireAuthenticatedUser } from "@/server/auth/current-user";
import { submitGuess } from "@/server/modules/guesses/guesses.service";
import { submitGuessSchema } from "@/server/modules/guesses/guesses.schemas";
import { ensureUserRecord } from "@/server/modules/users/users.service";
import { verifyTurnstileIfRequired } from "@/server/security/turnstile";
import {
  enforceRequestRateLimit,
  RATE_LIMITS,
} from "@/server/security/rate-limit";

const IDEMPOTENCY_HEADER = "idempotency-key";

export async function POST(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    const authUser = await requireAuthenticatedUser(request);
    const user = await ensureUserRecord(authUser);
    await enforceRequestRateLimit(
      request,
      "guess-submit",
      RATE_LIMITS.guessSubmit,
      user.id,
    );

    const body: unknown = await request.json();
    const parsed = submitGuessSchema.safeParse(body);
    if (!parsed.success) {
      throw validationError("Invalid guess payload", {
        issues: parsed.error.flatten(),
      });
    }

    const turnstileToken =
      typeof body === "object" &&
      body !== null &&
      "turnstileToken" in body &&
      typeof (body as { turnstileToken?: unknown }).turnstileToken === "string"
        ? (body as { turnstileToken: string }).turnstileToken
        : undefined;

    await verifyTurnstileIfRequired(turnstileToken);

    const idempotencyKey = request.headers.get(IDEMPOTENCY_HEADER) ?? undefined;

    const result = await submitGuess(user.id, parsed.data, { idempotencyKey });
    return jsonSuccess(result, requestId, 201);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
