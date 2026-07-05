import type { AttemptToken, AttemptTokenSource, Prisma } from "@prisma/client";
import { prisma } from "../../db/prisma";

export async function findFreeTokenForUserDraw(
  userId: string,
  drawId: string,
): Promise<AttemptToken | null> {
  return prisma.attemptToken.findUnique({
    where: {
      userId_drawId_source: {
        userId,
        drawId,
        source: "free",
      },
    },
  });
}

export async function createFreeToken(
  userId: string,
  drawId: string,
  issuedAt: Date,
): Promise<AttemptToken> {
  return prisma.attemptToken.create({
    data: {
      userId,
      drawId,
      source: "free",
      status: "issued",
      issuedAt,
    },
  });
}

export async function findTokenById(
  id: string,
): Promise<AttemptToken | null> {
  return prisma.attemptToken.findUnique({ where: { id } });
}

export async function listTokensForUserDraw(
  userId: string,
  drawId: string,
): Promise<AttemptToken[]> {
  return prisma.attemptToken.findMany({
    where: { userId, drawId },
    orderBy: { issuedAt: "asc" },
  });
}

export async function listTokensAdmin(options: {
  drawId?: string;
  userId?: string;
  source?: AttemptTokenSource;
  status?: AttemptToken["status"];
  skip: number;
  take: number;
}): Promise<{ tokens: AttemptToken[]; total: number }> {
  const where: Prisma.AttemptTokenWhereInput = {};
  if (options.drawId) {
    where.drawId = options.drawId;
  }
  if (options.userId) {
    where.userId = options.userId;
  }
  if (options.source) {
    where.source = options.source;
  }
  if (options.status) {
    where.status = options.status;
  }

  const [tokens, total] = await Promise.all([
    prisma.attemptToken.findMany({
      where,
      orderBy: { issuedAt: "desc" },
      skip: options.skip,
      take: options.take,
    }),
    prisma.attemptToken.count({ where }),
  ]);

  return { tokens, total };
}

export async function consumeTokenIfIssued(
  tokenId: string,
  userId: string,
  drawId: string,
  consumedAt: Date,
): Promise<number> {
  const result = await prisma.attemptToken.updateMany({
    where: {
      id: tokenId,
      userId,
      drawId,
      status: "issued",
    },
    data: {
      status: "consumed",
      consumedAt,
    },
  });

  return result.count;
}

export async function linkTokenToGuess(
  tokenId: string,
  guessId: string,
): Promise<void> {
  await prisma.attemptToken.update({
    where: { id: tokenId },
    data: { guessId },
  });
}
