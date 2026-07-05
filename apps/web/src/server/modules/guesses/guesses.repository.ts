import type { Guess, Prisma } from "@prisma/client";
import { prisma } from "../../db/prisma";

export async function createGuessRecord(data: {
  drawId: string;
  userId: string;
  attemptTokenId: string;
  guessNumber: number;
  submittedAt: Date;
}): Promise<Guess> {
  return prisma.guess.create({ data });
}

export async function findGuessByTokenId(
  attemptTokenId: string,
): Promise<Guess | null> {
  return prisma.guess.findUnique({ where: { attemptTokenId } });
}

export async function findGuessById(id: string): Promise<Guess | null> {
  return prisma.guess.findUnique({ where: { id } });
}

export async function listGuessesForUserDraw(
  userId: string,
  drawId: string,
): Promise<Guess[]> {
  return prisma.guess.findMany({
    where: { userId, drawId },
    orderBy: { submittedAt: "asc" },
  });
}

export async function listGuessesAdmin(options: {
  drawId?: string;
  userId?: string;
  skip: number;
  take: number;
}): Promise<{ guesses: Guess[]; total: number }> {
  const where: Prisma.GuessWhereInput = {};
  if (options.drawId) {
    where.drawId = options.drawId;
  }
  if (options.userId) {
    where.userId = options.userId;
  }

  const [guesses, total] = await Promise.all([
    prisma.guess.findMany({
      where,
      orderBy: { submittedAt: "desc" },
      skip: options.skip,
      take: options.take,
    }),
    prisma.guess.count({ where }),
  ]);

  return { guesses, total };
}

export async function submitGuessTransaction(input: {
  tokenId: string;
  userId: string;
  drawId: string;
  guessNumber: number;
  submittedAt: Date;
}): Promise<Guess | null> {
  return prisma.$transaction(async (tx) => {
    const consumeResult = await tx.attemptToken.updateMany({
      where: {
        id: input.tokenId,
        userId: input.userId,
        drawId: input.drawId,
        status: "issued",
      },
      data: {
        status: "consumed",
        consumedAt: input.submittedAt,
      },
    });

    if (consumeResult.count === 0) {
      return null;
    }

    const guess = await tx.guess.create({
      data: {
        drawId: input.drawId,
        userId: input.userId,
        attemptTokenId: input.tokenId,
        guessNumber: input.guessNumber,
        submittedAt: input.submittedAt,
      },
    });

    await tx.attemptToken.update({
      where: { id: input.tokenId },
      data: { guessId: guess.id },
    });

    return guess;
  });
}

export async function findIdempotencyRecord(
  key: string,
  userId: string,
  scope: string,
) {
  return prisma.idempotencyKey.findUnique({
    where: {
      key_userId_scope: { key, userId, scope },
    },
  });
}

export async function createIdempotencyRecord(data: {
  key: string;
  userId: string;
  scope: string;
  resourceId?: string;
  responseStatus: number;
  responseBody: Prisma.InputJsonValue;
  expiresAt: Date;
}) {
  return prisma.idempotencyKey.create({ data });
}
