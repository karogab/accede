import type { AttemptToken, Guess } from "@prisma/client";

export interface AttemptTokenUserResponse {
  id: string;
  drawId: string;
  source: string;
  status: string;
  issuedAt: string;
  consumedAt: string | null;
  guess?: GuessSummaryUserResponse;
}

export interface GuessSummaryUserResponse {
  id: string;
  guessNumber: number;
  submittedAt: string;
  status: string;
}

export function serializeGuessSummaryUser(
  guess: Pick<Guess, "id" | "guessNumber" | "submittedAt" | "isValid">,
): GuessSummaryUserResponse {
  return {
    id: guess.id,
    guessNumber: guess.guessNumber,
    submittedAt: guess.submittedAt.toISOString(),
    status: guess.isValid ? "valid" : "invalid",
  };
}

export function serializeAttemptTokenUser(
  token: AttemptToken,
  guess?: Pick<Guess, "id" | "guessNumber" | "submittedAt" | "isValid"> | null,
): AttemptTokenUserResponse {
  const response: AttemptTokenUserResponse = {
    id: token.id,
    drawId: token.drawId,
    source: token.source,
    status: token.status,
    issuedAt: token.issuedAt.toISOString(),
    consumedAt: token.consumedAt ? token.consumedAt.toISOString() : null,
  };

  if (guess) {
    response.guess = serializeGuessSummaryUser(guess);
  }

  return response;
}

export interface AttemptTokenAdminResponse {
  id: string;
  userId: string;
  drawId: string;
  source: string;
  status: string;
  issuedAt: string;
  consumedAt: string | null;
  guessId: string | null;
  createdAt: string;
}

export function serializeAttemptTokenAdminSafe(
  token: AttemptToken,
): AttemptTokenAdminResponse {
  return {
    id: token.id,
    userId: token.userId,
    drawId: token.drawId,
    source: token.source,
    status: token.status,
    issuedAt: token.issuedAt.toISOString(),
    consumedAt: token.consumedAt ? token.consumedAt.toISOString() : null,
    guessId: token.guessId,
    createdAt: token.createdAt.toISOString(),
  };
}
