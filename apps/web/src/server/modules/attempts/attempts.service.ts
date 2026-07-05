import type { AttemptToken, DailyDraw } from "@prisma/client";
import { Prisma } from "@prisma/client";
import * as drawRepository from "../draws/draw.repository";
import { findGuessById } from "../guesses/guesses.repository";
import {
  dateUtcFromDraw,
  getCurrentUtcDateString,
  hasDrawWindowEnded,
  hasDrawWindowStarted,
} from "../draws/draw-time";
import {
  noActiveDrawError,
} from "./attempts.errors";
import { assertCanClaimAttempt } from "../eligibility/eligibility.service";
import * as attemptsRepository from "./attempts.repository";
import {
  serializeAttemptTokenAdminSafe,
  serializeAttemptTokenUser,
} from "./attempts.serializer";

export async function findActiveDraw(
  now = new Date(),
): Promise<DailyDraw | null> {
  const dateUtc = getCurrentUtcDateString(now);
  const draw = await drawRepository.findDrawByDateUtc(dateUtc);
  if (!draw || draw.status !== "active") {
    return null;
  }

  if (
    !hasDrawWindowStarted(dateUtc, now) ||
    hasDrawWindowEnded(dateUtc, now)
  ) {
    return null;
  }

  return draw;
}

export async function resolveDrawByDateParam(
  dateUtc: string | undefined,
  now = new Date(),
): Promise<DailyDraw | null> {
  if (dateUtc) {
    return drawRepository.findDrawByDateUtc(dateUtc);
  }

  const currentDate = getCurrentUtcDateString(now);
  return drawRepository.findDrawByDateUtc(currentDate);
}

export async function claimFreeAttemptToken(
  userId: string,
  now = new Date(),
) {
  const draw = await findActiveDraw(now);
  if (!draw) {
    throw noActiveDrawError();
  }

  const existing = await attemptsRepository.findFreeTokenForUserDraw(
    userId,
    draw.id,
  );

  if (existing) {
    return buildClaimResponse(existing);
  }

  await assertCanClaimAttempt(userId, draw.id, now);

  try {
    const token = await attemptsRepository.createFreeToken(
      userId,
      draw.id,
      now,
    );
    return { token: serializeAttemptTokenUser(token) };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const raced = await attemptsRepository.findFreeTokenForUserDraw(
        userId,
        draw.id,
      );
      if (raced) {
        return buildClaimResponse(raced);
      }
    }
    throw error;
  }
}

async function buildClaimResponse(token: AttemptToken) {
  if (token.status === "consumed" && token.guessId) {
    const guess = await findGuessById(token.guessId);
    return {
      token: serializeAttemptTokenUser(token, guess),
    };
  }

  return { token: serializeAttemptTokenUser(token) };
}

export async function listMyAttemptTokens(
  userId: string,
  drawDateUtc: string | undefined,
  now = new Date(),
) {
  const draw = await resolveDrawByDateParam(drawDateUtc, now);
  if (!draw) {
    return { tokens: [], draw: null };
  }

  const tokens = await attemptsRepository.listTokensForUserDraw(
    userId,
    draw.id,
  );

  const serialized = await Promise.all(
    tokens.map(async (token) => {
      if (token.status === "consumed" && token.guessId) {
        const guess = await findGuessById(token.guessId);
        return serializeAttemptTokenUser(token, guess);
      }
      return serializeAttemptTokenUser(token);
    }),
  );

  return {
    tokens: serialized,
    draw: {
      id: draw.id,
      dateUtc: dateUtcFromDraw(draw),
      status: draw.status,
      minNumber: draw.minNumber,
      maxNumber: draw.maxNumber,
    },
  };
}

export async function listAttemptTokensAdmin(options: {
  drawId?: string;
  userId?: string;
  source?: "free" | "sponsor_ad";
  status?: "issued" | "consumed" | "revoked" | "expired";
  page: number;
  pageSize: number;
}) {
  const skip = (options.page - 1) * options.pageSize;
  const { tokens, total } = await attemptsRepository.listTokensAdmin({
    drawId: options.drawId,
    userId: options.userId,
    source: options.source,
    status: options.status,
    skip,
    take: options.pageSize,
  });

  return {
    tokens: tokens.map(serializeAttemptTokenAdminSafe),
    pagination: {
      page: options.page,
      pageSize: options.pageSize,
      total,
      totalPages: Math.ceil(total / options.pageSize),
    },
  };
}
