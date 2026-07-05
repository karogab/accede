import type {
  AdViewSession,
  AdViewSessionStatus,
  AttemptToken,
  Prisma,
  SponsorCampaign,
} from "@prisma/client";
import { prisma } from "../../db/prisma";

export async function findSponsorTokenForUserDraw(
  userId: string,
  drawId: string,
): Promise<AttemptToken | null> {
  return prisma.attemptToken.findUnique({
    where: {
      userId_drawId_source: {
        userId,
        drawId,
        source: "sponsor_ad",
      },
    },
  });
}

export async function findCompletedSessionForUserDraw(
  userId: string,
  drawId: string,
): Promise<AdViewSession | null> {
  return prisma.adViewSession.findFirst({
    where: { userId, drawId, status: "completed" },
  });
}

export async function findStartedSessionForUserDraw(
  userId: string,
  drawId: string,
): Promise<AdViewSession | null> {
  return prisma.adViewSession.findFirst({
    where: { userId, drawId, status: "started" },
    orderBy: { startedAt: "desc" },
  });
}

export async function findSessionById(
  id: string,
): Promise<(AdViewSession & { campaign: SponsorCampaign }) | null> {
  return prisma.adViewSession.findUnique({
    where: { id },
    include: { campaign: true },
  });
}

export async function createAdViewSession(
  data: Prisma.AdViewSessionCreateInput,
): Promise<AdViewSession> {
  return prisma.adViewSession.create({ data });
}

export async function listSessionsAdmin(options: {
  status?: AdViewSessionStatus;
  drawId?: string;
  userId?: string;
  campaignId?: string;
  skip: number;
  take: number;
}): Promise<{ sessions: AdViewSession[]; total: number }> {
  const where: Prisma.AdViewSessionWhereInput = {};
  if (options.status) {
    where.status = options.status;
  }
  if (options.drawId) {
    where.drawId = options.drawId;
  }
  if (options.userId) {
    where.userId = options.userId;
  }
  if (options.campaignId) {
    where.campaignId = options.campaignId;
  }

  const [sessions, total] = await Promise.all([
    prisma.adViewSession.findMany({
      where,
      orderBy: { startedAt: "desc" },
      skip: options.skip,
      take: options.take,
    }),
    prisma.adViewSession.count({ where }),
  ]);

  return { sessions, total };
}

export async function expireStaleStartedSessions(
  cutoff: Date,
  now: Date,
): Promise<number> {
  const result = await prisma.adViewSession.updateMany({
    where: {
      status: "started",
      startedAt: { lt: cutoff },
    },
    data: {
      status: "expired",
      invalidReason: "Session expired before completion",
      updatedAt: now,
    },
  });

  return result.count;
}

export async function findUserSessionForDraw(
  userId: string,
  drawId: string,
): Promise<AdViewSession | null> {
  return prisma.adViewSession.findFirst({
    where: { userId, drawId },
    orderBy: { startedAt: "desc" },
  });
}

export async function markSessionInvalid(
  sessionId: string,
  reason: string,
  watchDurationMs: number,
  skipUsed: boolean,
  now: Date,
): Promise<AdViewSession> {
  return prisma.adViewSession.update({
    where: { id: sessionId },
    data: {
      status: "invalid",
      invalidReason: reason,
      watchDurationMs,
      skipUsed,
      updatedAt: now,
    },
  });
}

export interface CompleteSessionResult {
  session: AdViewSession;
  token: AttemptToken;
  created: boolean;
}

export async function completeSessionAndMintToken(input: {
  sessionId: string;
  userId: string;
  drawId: string;
  watchDurationMs: number;
  skipUsed: boolean;
  now: Date;
}): Promise<CompleteSessionResult> {
  return prisma.$transaction(async (tx) => {
    const existingToken = await tx.attemptToken.findUnique({
      where: {
        userId_drawId_source: {
          userId: input.userId,
          drawId: input.drawId,
          source: "sponsor_ad",
        },
      },
    });

    if (existingToken) {
      const session = await tx.adViewSession.findUniqueOrThrow({
        where: { id: input.sessionId },
      });
      return { session, token: existingToken, created: false };
    }

    const claim = await tx.adViewSession.updateMany({
      where: {
        id: input.sessionId,
        userId: input.userId,
        status: "started",
      },
      data: {
        status: "completed",
        completedAt: input.now,
        watchDurationMs: input.watchDurationMs,
        skipUsed: input.skipUsed,
        updatedAt: input.now,
      },
    });

    if (claim.count === 0) {
      const current = await tx.adViewSession.findUnique({
        where: { id: input.sessionId },
      });
      if (current?.status === "completed" && current.attemptTokenId) {
        const token = await tx.attemptToken.findUniqueOrThrow({
          where: { id: current.attemptTokenId },
        });
        return { session: current, token, created: false };
      }
      throw new Error("SESSION_CLAIM_FAILED");
    }

    const token = await tx.attemptToken.create({
      data: {
        userId: input.userId,
        drawId: input.drawId,
        source: "sponsor_ad",
        status: "issued",
        issuedAt: input.now,
        adViewSessionId: input.sessionId,
      },
    });

    const session = await tx.adViewSession.update({
      where: { id: input.sessionId },
      data: { attemptTokenId: token.id },
    });

    return { session, token, created: true };
  });
}
