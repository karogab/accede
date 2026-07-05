import type { DailyDraw, Guess, UserProfile, Winner } from "@prisma/client";
import { COMMIT_REVEAL_VERSION } from "@accede/shared";
import { dateUtcFromDraw } from "../draws/draw-time";
import { serializeDrawVerification } from "../draws/draw.serializer";
import type {
  ComputeWinnersResult,
  PublicResultPayload,
  UserGuessResult,
  WinnerSummary,
} from "./winners.types";
import { maskPublicUserLabel } from "./winners.utils";

function formatPrizeAmount(
  value: Winner["grossShareAmount"] | DailyDraw["grossPrizeAmount"],
): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value.toString();
}

export function serializeWinnerPublic(
  winner: Winner,
  profile: Pick<UserProfile, "displayName"> | null,
): {
  maskedLabel: string;
  rank: number;
  absoluteDelta: number;
  guessNumber: number;
  submittedAt: string;
  grossShareAmount: string | null;
  grossShareCurrency: string | null;
  status: string;
} {
  return {
    maskedLabel: maskPublicUserLabel(winner.userId, profile?.displayName ?? null),
    rank: winner.rank,
    absoluteDelta: winner.absoluteDelta,
    guessNumber: 0,
    submittedAt: "",
    grossShareAmount: formatPrizeAmount(winner.grossShareAmount),
    grossShareCurrency: winner.grossShareCurrency,
    status: winner.status,
  };
}

export function serializeWinnerAdmin(winner: Winner): {
  id: string;
  drawId: string;
  guessId: string;
  userId: string;
  rank: number;
  absoluteDelta: number;
  grossShareAmount: string | null;
  grossShareCurrency: string | null;
  status: string;
  notifiedAt: string | null;
  responseDeadlineAt: string | null;
  createdAt: string;
  updatedAt: string;
} {
  return {
    id: winner.id,
    drawId: winner.drawId,
    guessId: winner.guessId,
    userId: winner.userId,
    rank: winner.rank,
    absoluteDelta: winner.absoluteDelta,
    grossShareAmount: formatPrizeAmount(winner.grossShareAmount),
    grossShareCurrency: winner.grossShareCurrency,
    status: winner.status,
    notifiedAt: winner.notifiedAt ? winner.notifiedAt.toISOString() : null,
    responseDeadlineAt: winner.responseDeadlineAt
      ? winner.responseDeadlineAt.toISOString()
      : null,
    createdAt: winner.createdAt.toISOString(),
    updatedAt: winner.updatedAt.toISOString(),
  };
}

export function serializeUserResult(
  guess: Guess,
  tokenSource: string,
): UserGuessResult {
  return {
    id: guess.id,
    guessNumber: guess.guessNumber,
    submittedAt: guess.submittedAt.toISOString(),
    absoluteDelta: guess.absoluteDelta,
    rank: guess.rank,
    tokenSource,
    status: guess.isValid ? "valid" : "invalid",
  };
}

export function serializeWinnerSummary(input: {
  rankedWinners: Array<{
    userId: string;
    guessNumber: number;
    absoluteDelta: number;
    submittedAt: Date;
    displayName: string | null;
  }>;
}): WinnerSummary {
  if (input.rankedWinners.length === 0) {
    return {
      hasWinner: false,
      winningGuessNumber: null,
      absoluteDelta: null,
      submittedAt: null,
      coWinnerCount: 0,
      maskedWinnerLabels: [],
    };
  }

  const primary = input.rankedWinners[0];
  if (!primary) {
    return {
      hasWinner: false,
      winningGuessNumber: null,
      absoluteDelta: null,
      submittedAt: null,
      coWinnerCount: 0,
      maskedWinnerLabels: [],
    };
  }

  return {
    hasWinner: true,
    winningGuessNumber: primary.guessNumber,
    absoluteDelta: primary.absoluteDelta,
    submittedAt: primary.submittedAt.toISOString(),
    coWinnerCount: input.rankedWinners.length,
    maskedWinnerLabels: input.rankedWinners.map((winner) =>
      maskPublicUserLabel(winner.userId, winner.displayName),
    ),
  };
}

export function serializePublicResult(input: {
  draw: DailyDraw;
  winners: Array<
    Winner & {
      guess: Guess;
      user: { profile: UserProfile | null };
    }
  >;
  userGuesses: UserGuessResult[] | null;
}): PublicResultPayload {
  const verification = serializeDrawVerification(input.draw);
  const coWinners = input.winners
    .filter((winner) => winner.rank === 1)
    .map((winner) => ({
      userId: winner.userId,
      guessNumber: winner.guess.guessNumber,
      absoluteDelta: winner.absoluteDelta,
      submittedAt: winner.guess.submittedAt,
      displayName: winner.user.profile?.displayName ?? null,
    }))
    .sort(
      (a, b) =>
        a.submittedAt.getTime() - b.submittedAt.getTime() ||
        a.userId.localeCompare(b.userId),
    );

  return {
    draw: {
      id: input.draw.id,
      dateUtc: dateUtcFromDraw(input.draw),
      minNumber: input.draw.minNumber,
      maxNumber: input.draw.maxNumber,
      status: input.draw.status,
      commitHash: input.draw.commitHash,
      secretNumber: input.draw.secretNumber!,
      salt: input.draw.salt!,
      revealPublishedAt: input.draw.revealPublishedAt
        ? input.draw.revealPublishedAt.toISOString()
        : null,
      winnerComputedAt: input.draw.winnerComputedAt
        ? input.draw.winnerComputedAt.toISOString()
        : null,
      grossPrizeAmount: formatPrizeAmount(input.draw.grossPrizeAmount),
      grossPrizeCurrency: input.draw.grossPrizeCurrency,
    },
    verification: {
      payload: verification.payload,
      commitHash: verification.commitHash,
      recomputedHash: verification.recomputedHash,
      valid: verification.valid,
      version: COMMIT_REVEAL_VERSION,
    },
    winnerSummary: serializeWinnerSummary({ rankedWinners: coWinners }),
    currentUserResult: input.userGuesses,
  };
}

export function serializeComputeWinnersResult(input: {
  draw: DailyDraw;
  winners: Winner[];
  validGuessCount: number;
}): ComputeWinnersResult {
  const coWinnerCount = input.winners.filter((winner) => winner.rank === 1).length;
  return {
    drawId: input.draw.id,
    dateUtc: dateUtcFromDraw(input.draw),
    winnerComputedAt: input.draw.winnerComputedAt!.toISOString(),
    hasWinner: coWinnerCount > 0,
    coWinnerCount,
    winnerCount: input.winners.length,
    validGuessCount: input.validGuessCount,
  };
}

export function serializeAdminRankingRow(input: {
  guess: Guess;
  tokenSource: string;
  displayName: string | null;
  email: string;
}): {
  guessId: string;
  userId: string;
  maskedLabel: string;
  email: string;
  guessNumber: number;
  submittedAt: string;
  absoluteDelta: number | null;
  rank: number | null;
  tokenSource: string;
  isValid: boolean;
} {
  return {
    guessId: input.guess.id,
    userId: input.guess.userId,
    maskedLabel: maskPublicUserLabel(input.guess.userId, input.displayName),
    email: input.email,
    guessNumber: input.guess.guessNumber,
    submittedAt: input.guess.submittedAt.toISOString(),
    absoluteDelta: input.guess.absoluteDelta,
    rank: input.guess.rank,
    tokenSource: input.tokenSource,
    isValid: input.guess.isValid,
  };
}
