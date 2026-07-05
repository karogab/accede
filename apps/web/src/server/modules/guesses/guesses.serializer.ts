import type { AttemptToken, DailyDraw, Guess } from "@prisma/client";
import { dateUtcFromDraw } from "../draws/draw-time";

export interface GuessUserResponse {
  id: string;
  drawId: string;
  attemptTokenId: string;
  guessNumber: number;
  submittedAt: string;
  status: string;
  tokenSource?: string;
  draw?: {
    dateUtc: string;
    minNumber: number;
    maxNumber: number;
    status: string;
  };
}

export function serializeGuessUser(
  guess: Guess,
  tokenSource?: AttemptToken["source"],
  draw?: DailyDraw | null,
): GuessUserResponse {
  const response: GuessUserResponse = {
    id: guess.id,
    drawId: guess.drawId,
    attemptTokenId: guess.attemptTokenId,
    guessNumber: guess.guessNumber,
    submittedAt: guess.submittedAt.toISOString(),
    status: guess.isValid ? "valid" : "invalid",
  };

  if (tokenSource) {
    response.tokenSource = tokenSource;
  }

  if (draw) {
    response.draw = {
      dateUtc: dateUtcFromDraw(draw),
      minNumber: draw.minNumber,
      maxNumber: draw.maxNumber,
      status: draw.status,
    };
  }

  return response;
}

export interface GuessAdminResponse {
  id: string;
  drawId: string;
  userId: string;
  attemptTokenId: string;
  guessNumber: number;
  submittedAt: string;
  isValid: boolean;
  invalidReason: string | null;
  createdAt: string;
}

export function serializeGuessAdminSafe(guess: Guess): GuessAdminResponse {
  return {
    id: guess.id,
    drawId: guess.drawId,
    userId: guess.userId,
    attemptTokenId: guess.attemptTokenId,
    guessNumber: guess.guessNumber,
    submittedAt: guess.submittedAt.toISOString(),
    isValid: guess.isValid,
    invalidReason: guess.invalidReason,
    createdAt: guess.createdAt.toISOString(),
  };
}
