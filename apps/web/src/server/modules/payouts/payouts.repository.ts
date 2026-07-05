import type { PayoutRequest, PayoutStatus, Prisma, Winner } from "@prisma/client";
import { prisma } from "../../db/prisma";

export async function findPayoutById(id: string): Promise<PayoutRequest | null> {
  return prisma.payoutRequest.findUnique({ where: { id } });
}

export async function findPayoutByWinnerId(
  winnerId: string,
): Promise<PayoutRequest | null> {
  return prisma.payoutRequest.findUnique({ where: { winnerId } });
}

export async function createPayoutRequest(
  data: Prisma.PayoutRequestUncheckedCreateInput,
): Promise<PayoutRequest> {
  return prisma.payoutRequest.create({ data });
}

export async function updatePayoutRequest(
  id: string,
  data: Prisma.PayoutRequestUncheckedUpdateInput,
): Promise<PayoutRequest> {
  return prisma.payoutRequest.update({ where: { id }, data });
}

export async function listPayoutsAdmin(options: {
  status?: PayoutStatus;
  userId?: string;
  drawId?: string;
  skip: number;
  take: number;
}): Promise<{ payouts: PayoutRequest[]; total: number }> {
  const where: Prisma.PayoutRequestWhereInput = {};
  if (options.status) where.status = options.status;
  if (options.userId) where.userId = options.userId;
  if (options.drawId) where.drawId = options.drawId;

  const [payouts, total] = await Promise.all([
    prisma.payoutRequest.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: options.skip,
      take: options.take,
    }),
    prisma.payoutRequest.count({ where }),
  ]);

  return { payouts, total };
}

export async function listUserPayouts(
  userId: string,
): Promise<PayoutRequest[]> {
  return prisma.payoutRequest.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function findExpiredWinnerResponses(
  now: Date,
): Promise<PayoutRequest[]> {
  return prisma.payoutRequest.findMany({
    where: {
      status: "pending_winner_response",
      winnerResponseDeadlineAt: { lt: now },
    },
    orderBy: { winnerResponseDeadlineAt: "asc" },
  });
}

export async function findExpiredKycDeadlines(
  now: Date,
): Promise<PayoutRequest[]> {
  return prisma.payoutRequest.findMany({
    where: {
      status: { in: ["winner_responded", "pending_kyc"] },
      kycDeadlineAt: { lt: now },
    },
    orderBy: { kycDeadlineAt: "asc" },
  });
}

export interface ForfeitPromotionResult {
  forfeitedWinner: Winner;
  promotedWinner: Winner | null;
  promotedPayout: PayoutRequest | null;
}

/**
 * Atomically forfeit a winner (and its payout) and deterministically promote
 * the next best-ranked valid guess whose user does not already have a winner
 * row for that draw. The replacement inherits the forfeited winner's gross
 * share so the prize does not silently change size.
 */
export async function forfeitWinnerAndPromote(params: {
  winnerId: string;
  payoutStatus?: PayoutStatus;
  now: Date;
}): Promise<ForfeitPromotionResult> {
  return prisma.$transaction(async (tx) => {
    const winner = await tx.winner.findUnique({
      where: { id: params.winnerId },
    });
    if (!winner) {
      throw new Error("WINNER_NOT_FOUND");
    }

    const forfeitedWinner = await tx.winner.update({
      where: { id: winner.id },
      data: { status: "forfeited" },
    });

    const existingPayout = await tx.payoutRequest.findUnique({
      where: { winnerId: winner.id },
    });
    if (existingPayout && existingPayout.status !== "paid") {
      await tx.payoutRequest.update({
        where: { id: existingPayout.id },
        data: { status: params.payoutStatus ?? "forfeited" },
      });
    }

    const existingWinners = await tx.winner.findMany({
      where: { drawId: winner.drawId },
      select: { userId: true },
    });
    const excludedUserIds = existingWinners.map((row) => row.userId);

    const next = await tx.guess.findFirst({
      where: {
        drawId: winner.drawId,
        isValid: true,
        rank: { not: null },
        userId: { notIn: excludedUserIds },
      },
      orderBy: [{ rank: "asc" }, { submittedAt: "asc" }, { id: "asc" }],
    });

    if (!next) {
      return { forfeitedWinner, promotedWinner: null, promotedPayout: null };
    }

    const promotedWinner = await tx.winner.create({
      data: {
        drawId: winner.drawId,
        guessId: next.id,
        userId: next.userId,
        rank: next.rank ?? winner.rank,
        absoluteDelta: next.absoluteDelta ?? 0,
        grossShareAmount: winner.grossShareAmount,
        grossShareCurrency: winner.grossShareCurrency,
        status: "pending_review",
      },
    });

    const promotedPayout = await tx.payoutRequest.create({
      data: {
        winnerId: promotedWinner.id,
        userId: next.userId,
        drawId: winner.drawId,
        status: "pending_winner_response",
        grossAmount: winner.grossShareAmount,
        currency: winner.grossShareCurrency,
      },
    });

    return { forfeitedWinner, promotedWinner, promotedPayout };
  });
}
