import { computeCommitHash } from "@accede/shared";
import type { WinnerStatus } from "@prisma/client";
import { createAuditLog } from "../../audit/audit-log.service";
import * as drawRepository from "../draws/draw.repository";
import { drawNotRevealedError } from "../draws/draw.errors";
import { dateUtcFromDraw } from "../draws/draw-time";
import {
  hashVerificationFailedError,
  rankingNotAvailableError,
  resultNotAvailableError,
  resultNotComputedError,
  winnerComputeDrawNotFoundError,
  winnerComputeDrawNotRevealedError,
  winnerComputeFailedError,
  winnerNotFoundError,
} from "./winners.errors";
import { splitGrossPrizeAmongCoWinners } from "./winners-prize-split";
import {
  getCoWinners,
  rankValidGuesses,
  type GuessForRanking,
} from "./winners-ranking";
import * as winnersRepository from "./winners.repository";
import {
  serializeAdminRankingRow,
  serializeComputeWinnersResult,
  serializePublicResult,
  serializeUserResult,
  serializeWinnerAdmin,
} from "./winners.serializer";

export interface AdminMutationContext {
  requestId: string;
  actorId: string;
  ipHash?: string | null;
}

function verifyDrawCommitHash(
  draw: NonNullable<Awaited<ReturnType<typeof drawRepository.findDrawById>>>,
): void {
  if (
    draw.secretNumber === null ||
    draw.salt === null ||
    draw.commitHash === null
  ) {
    throw hashVerificationFailedError();
  }

  const recomputed = computeCommitHash({
    drawId: draw.id,
    dateUtc: dateUtcFromDraw(draw),
    minNumber: draw.minNumber,
    maxNumber: draw.maxNumber,
    secretNumber: draw.secretNumber,
    salt: draw.salt,
  });

  if (recomputed !== draw.commitHash) {
    throw hashVerificationFailedError();
  }
}

function assertDrawReadyForCompute(
  draw: NonNullable<Awaited<ReturnType<typeof drawRepository.findDrawById>>>,
): void {
  if (draw.status !== "revealed") {
    throw winnerComputeDrawNotRevealedError();
  }
  verifyDrawCommitHash(draw);
}

export async function computeWinnersForDraw(
  drawId: string,
  context?: AdminMutationContext,
  now = new Date(),
) {
  const draw = await drawRepository.findDrawById(drawId);
  if (!draw) {
    throw winnerComputeDrawNotFoundError();
  }

  if (draw.winnerComputedAt) {
    const winners = await winnersRepository.findWinnersByDrawId(drawId);
    const validGuessCount = (
      await winnersRepository.listValidGuessesForDraw(drawId)
    ).length;
    return serializeComputeWinnersResult({
      draw,
      winners,
      validGuessCount,
    });
  }

  assertDrawReadyForCompute(draw);

  const validGuesses = await winnersRepository.listValidGuessesForDraw(drawId);
  const guessesForRanking: GuessForRanking[] = validGuesses.map((guess) => ({
    id: guess.id,
    userId: guess.userId,
    guessNumber: guess.guessNumber,
    submittedAt: guess.submittedAt,
    tokenSource: guess.attemptToken.source,
  }));

  const ranked = rankValidGuesses(
    guessesForRanking,
    draw.secretNumber as number,
  );
  const coWinners = getCoWinners(ranked);
  const grossShares = splitGrossPrizeAmongCoWinners(
    draw.grossPrizeAmount?.toString() ?? null,
    draw.grossPrizeCurrency,
    coWinners.map((winner) => ({
      guessId: winner.id,
      submittedAt: winner.submittedAt,
    })),
  );
  const shareByGuessId = new Map(
    grossShares.map((share) => [share.guessId, share]),
  );

  try {
    const persisted = await winnersRepository.persistWinnerComputation({
      drawId,
      computedAt: now,
      rankedUpdates: ranked.map((row) => ({
        guessId: row.id,
        absoluteDelta: row.absoluteDelta,
        rank: row.rank,
      })),
      winnerRows: coWinners.map((winner) => {
        const share = shareByGuessId.get(winner.id);
        return {
          guessId: winner.id,
          userId: winner.userId,
          rank: 1,
          absoluteDelta: winner.absoluteDelta,
          grossShareAmount: share?.grossShareAmount ?? null,
          grossShareCurrency: share?.grossShareCurrency ?? null,
        };
      }),
    });

    const updatedDraw = await drawRepository.findDrawById(drawId);
    if (!updatedDraw) {
      throw winnerComputeFailedError();
    }

    if (context) {
      await createAuditLog({
        actorType: "admin",
        actorId: context.actorId,
        action: "winner.compute",
        entityType: "daily_draw",
        entityId: drawId,
        afterState: {
          drawId,
          winnerComputedAt: updatedDraw.winnerComputedAt?.toISOString() ?? null,
          coWinnerCount: coWinners.length,
          validGuessCount: persisted.validGuessCount,
        },
        ipHash: context.ipHash ?? null,
        requestId: context.requestId,
      });
    }

    return serializeComputeWinnersResult({
      draw: updatedDraw,
      winners: persisted.winners,
      validGuessCount: persisted.validGuessCount,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "DRAW_NOT_FOUND") {
      throw winnerComputeDrawNotFoundError();
    }
    const existingDraw = await drawRepository.findDrawById(drawId);
    if (existingDraw?.winnerComputedAt) {
      const winners = await winnersRepository.findWinnersByDrawId(drawId);
      return serializeComputeWinnersResult({
        draw: existingDraw,
        winners,
        validGuessCount: validGuesses.length,
      });
    }
    throw winnerComputeFailedError();
  }
}

export async function getPublicResult(dateUtc: string, userId?: string | null) {
  const draw = await drawRepository.findDrawByDateUtc(dateUtc);
  if (!draw) {
    throw resultNotAvailableError();
  }
  if (draw.status !== "revealed") {
    throw drawNotRevealedError();
  }
  if (!draw.winnerComputedAt) {
    throw resultNotComputedError();
  }

  const winners = await winnersRepository.findWinnersWithDetailsByDrawId(draw.id);
  const userGuesses = userId
    ? (await winnersRepository.listUserGuessesForDraw(userId, draw.id)).map(
        (guess) => serializeUserResult(guess, guess.attemptToken.source),
      )
    : null;

  return serializePublicResult({
    draw,
    winners,
    userGuesses,
  });
}

export async function getUserResultForDraw(userId: string, dateUtc: string) {
  const draw = await drawRepository.findDrawByDateUtc(dateUtc);
  if (!draw) {
    throw resultNotAvailableError();
  }
  if (draw.status !== "revealed") {
    throw drawNotRevealedError();
  }
  if (!draw.winnerComputedAt) {
    throw resultNotComputedError();
  }

  const guesses = await winnersRepository.listUserGuessesForDraw(userId, draw.id);
  return {
    draw: {
      id: draw.id,
      dateUtc: dateUtcFromDraw(draw),
      status: draw.status,
      winnerComputedAt: draw.winnerComputedAt.toISOString(),
    },
    guesses: guesses.map((guess) =>
      serializeUserResult(guess, guess.attemptToken.source),
    ),
  };
}

export async function getAdminWinners(options: {
  page: number;
  pageSize: number;
  drawId?: string;
  userId?: string;
  status?: WinnerStatus;
}) {
  const skip = (options.page - 1) * options.pageSize;
  const { winners, total } = await winnersRepository.listWinnersAdmin({
    drawId: options.drawId,
    userId: options.userId,
    status: options.status,
    skip,
    take: options.pageSize,
  });

  return {
    winners: winners.map(serializeWinnerAdmin),
    pagination: {
      page: options.page,
      pageSize: options.pageSize,
      total,
      totalPages: Math.ceil(total / options.pageSize),
    },
  };
}

export async function getAdminWinnerById(id: string) {
  const winner = await winnersRepository.findWinnerById(id);
  if (!winner) {
    throw winnerNotFoundError();
  }
  return serializeWinnerAdmin(winner);
}

export async function getAdminDrawRanking(
  drawId: string,
  page: number,
  pageSize: number,
) {
  const draw = await drawRepository.findDrawById(drawId);
  if (!draw) {
    throw winnerComputeDrawNotFoundError();
  }
  if (draw.status !== "revealed" || !draw.winnerComputedAt) {
    throw rankingNotAvailableError();
  }

  const skip = (page - 1) * pageSize;
  const { guesses, total } = await winnersRepository.listRankingForDraw({
    drawId,
    skip,
    take: pageSize,
  });

  return {
    drawId,
    dateUtc: dateUtcFromDraw(draw),
    ranking: guesses.map((guess) =>
      serializeAdminRankingRow({
        guess,
        tokenSource: guess.attemptToken.source,
        displayName: guess.user.profile?.displayName ?? null,
        email: guess.user.email,
      }),
    ),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  };
}

export async function runComputeWinnersForDueDraws(
  requestId: string,
  now = new Date(),
) {
  const draws = await winnersRepository.findRevealedDrawsPendingCompute();
  const computed = [];

  for (const draw of draws) {
    const result = await computeWinnersForDraw(draw.id, {
      requestId,
      actorId: "system",
    }, now);
    computed.push(result);
  }

  return { computedCount: computed.length, draws: computed };
}
