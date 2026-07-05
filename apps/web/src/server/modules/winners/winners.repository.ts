import type { Prisma, Winner, WinnerStatus } from "@prisma/client";
import { prisma } from "../../db/prisma";

export async function findWinnersByDrawId(drawId: string): Promise<Winner[]> {
  return prisma.winner.findMany({
    where: { drawId },
    orderBy: [{ rank: "asc" }, { createdAt: "asc" }],
  });
}

export async function findWinnerById(id: string): Promise<Winner | null> {
  return prisma.winner.findUnique({ where: { id } });
}

export async function findWinnersWithDetailsByDrawId(drawId: string) {
  return prisma.winner.findMany({
    where: { drawId },
    include: {
      guess: true,
      user: { include: { profile: true } },
    },
    orderBy: [{ rank: "asc" }, { createdAt: "asc" }],
  });
}

export async function listWinnersAdmin(options: {
  drawId?: string;
  userId?: string;
  status?: WinnerStatus;
  skip: number;
  take: number;
}): Promise<{ winners: Winner[]; total: number }> {
  const where: Prisma.WinnerWhereInput = {};
  if (options.drawId) {
    where.drawId = options.drawId;
  }
  if (options.userId) {
    where.userId = options.userId;
  }
  if (options.status) {
    where.status = options.status;
  }

  const [winners, total] = await Promise.all([
    prisma.winner.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip: options.skip,
      take: options.take,
    }),
    prisma.winner.count({ where }),
  ]);

  return { winners, total };
}

export async function listValidGuessesForDraw(drawId: string) {
  return prisma.guess.findMany({
    where: { drawId, isValid: true },
    include: { attemptToken: { select: { source: true } } },
    orderBy: [{ submittedAt: "asc" }, { id: "asc" }],
  });
}

export async function listRankingForDraw(options: {
  drawId: string;
  skip: number;
  take: number;
}) {
  const where = { drawId: options.drawId, isValid: true };
  const [guesses, total] = await Promise.all([
    prisma.guess.findMany({
      where,
      include: {
        attemptToken: { select: { source: true } },
        user: { select: { email: true, profile: { select: { displayName: true } } } },
      },
      orderBy: [
        { absoluteDelta: "asc" },
        { submittedAt: "asc" },
        { id: "asc" },
      ],
      skip: options.skip,
      take: options.take,
    }),
    prisma.guess.count({ where }),
  ]);

  return { guesses, total };
}

export async function listUserGuessesForDraw(userId: string, drawId: string) {
  return prisma.guess.findMany({
    where: { userId, drawId },
    include: { attemptToken: { select: { source: true } } },
    orderBy: { submittedAt: "asc" },
  });
}

export async function findRevealedDrawsPendingCompute(): Promise<
  Array<{ id: string }>
> {
  return prisma.dailyDraw.findMany({
    where: { status: "revealed", winnerComputedAt: null },
    select: { id: true },
    orderBy: { dateUtc: "asc" },
  });
}

export async function persistWinnerComputation(input: {
  drawId: string;
  computedAt: Date;
  rankedUpdates: Array<{
    guessId: string;
    absoluteDelta: number;
    rank: number;
  }>;
  winnerRows: Array<{
    guessId: string;
    userId: string;
    rank: number;
    absoluteDelta: number;
    grossShareAmount: string | null;
    grossShareCurrency: string | null;
  }>;
}): Promise<{ drawId: string; winners: Winner[]; validGuessCount: number }> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM daily_draws WHERE id = ${input.drawId}::uuid FOR UPDATE`;

    const draw = await tx.dailyDraw.findUnique({ where: { id: input.drawId } });
    if (!draw) {
      throw new Error("DRAW_NOT_FOUND");
    }
    if (draw.winnerComputedAt) {
      const winners = await tx.winner.findMany({ where: { drawId: input.drawId } });
      const validGuessCount = await tx.guess.count({
        where: { drawId: input.drawId, isValid: true },
      });
      return { drawId: input.drawId, winners, validGuessCount };
    }

    for (const update of input.rankedUpdates) {
      await tx.guess.update({
        where: { id: update.guessId },
        data: {
          absoluteDelta: update.absoluteDelta,
          rank: update.rank,
        },
      });
    }

    const winners: Winner[] = [];
    for (const row of input.winnerRows) {
      const created = await tx.winner.create({
        data: {
          drawId: input.drawId,
          guessId: row.guessId,
          userId: row.userId,
          rank: row.rank,
          absoluteDelta: row.absoluteDelta,
          grossShareAmount: row.grossShareAmount,
          grossShareCurrency: row.grossShareCurrency,
          status: "pending_review",
        },
      });
      winners.push(created);
    }

    await tx.dailyDraw.update({
      where: { id: input.drawId },
      data: { winnerComputedAt: input.computedAt },
    });

    return {
      drawId: input.drawId,
      winners,
      validGuessCount: input.rankedUpdates.length,
    };
  });
}
