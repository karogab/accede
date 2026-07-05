import type { SubmitGuessInput } from "@accede/shared";
import { IDEMPOTENCY_SCOPES } from "@accede/shared";
import { Prisma } from "@prisma/client";
import { findActiveDraw, resolveDrawByDateParam } from "../attempts/attempts.service";
import * as attemptsRepository from "../attempts/attempts.repository";
import {
  dateUtcFromDraw,
  hasDrawWindowEnded,
  hasDrawWindowStarted,
} from "../draws/draw-time";
import {
  attemptTokenNotFoundError,
  tokenAlreadyConsumedError,
  tokenDrawMismatchError,
  tokenExpiredError,
  tokenRevokedError,
  tokenUserMismatchError,
} from "../attempts/attempts.errors";
import {
  guessAlreadySubmittedError,
  guessDrawNotActiveError,
  guessInvalidNumberError,
  guessOutOfRangeError,
  idempotencyConflictError,
} from "./guesses.errors";
import { assertCanSubmitGuess } from "../eligibility/eligibility.service";
import * as guessesRepository from "./guesses.repository";
import {
  serializeGuessAdminSafe,
  serializeGuessUser,
} from "./guesses.serializer";

const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;

type SubmitGuessResult = { guess: ReturnType<typeof serializeGuessUser> };

function parseCachedSubmitGuess(body: Prisma.JsonValue): SubmitGuessResult {
  return body as unknown as SubmitGuessResult;
}

function assertGuessNumberIsInteger(guessNumber: number): void {
  if (!Number.isInteger(guessNumber)) {
    throw guessInvalidNumberError();
  }
}

function assertGuessInRange(
  guessNumber: number,
  minNumber: number,
  maxNumber: number,
): void {
  if (guessNumber < minNumber || guessNumber > maxNumber) {
    throw guessOutOfRangeError(minNumber, maxNumber);
  }
}

async function resolveTokenFailure(
  tokenId: string,
  userId: string,
  activeDrawId: string,
): Promise<never> {
  const existingGuess = await guessesRepository.findGuessByTokenId(tokenId);
  if (existingGuess) {
    if (existingGuess.userId === userId) {
      throw guessAlreadySubmittedError();
    }
    throw tokenAlreadyConsumedError();
  }

  const token = await attemptsRepository.findTokenById(tokenId);
  if (!token) {
    throw attemptTokenNotFoundError();
  }
  if (token.userId !== userId) {
    throw tokenUserMismatchError();
  }
  if (token.drawId !== activeDrawId) {
    throw tokenDrawMismatchError();
  }
  if (token.status === "revoked") {
    throw tokenRevokedError();
  }
  if (token.status === "expired") {
    throw tokenExpiredError();
  }
  if (token.status === "consumed") {
    throw tokenAlreadyConsumedError();
  }

  throw tokenAlreadyConsumedError();
}

export async function submitGuess(
  userId: string,
  input: SubmitGuessInput,
  options: {
    idempotencyKey?: string;
    now?: Date;
  } = {},
) {
  const now = options.now ?? new Date();
  assertGuessNumberIsInteger(input.guessNumber);

  if (options.idempotencyKey) {
    const cached = await guessesRepository.findIdempotencyRecord(
      options.idempotencyKey,
      userId,
      IDEMPOTENCY_SCOPES.GUESS_SUBMIT,
    );
    if (cached) {
      return parseCachedSubmitGuess(cached.responseBody);
    }
  }

  const draw = await findActiveDraw(now);
  if (!draw) {
    throw guessDrawNotActiveError();
  }

  const dateUtc = dateUtcFromDraw(draw);
  if (
    draw.status !== "active" ||
    !hasDrawWindowStarted(dateUtc, now) ||
    hasDrawWindowEnded(dateUtc, now)
  ) {
    throw guessDrawNotActiveError();
  }

  assertGuessInRange(input.guessNumber, draw.minNumber, draw.maxNumber);

  const token = await attemptsRepository.findTokenById(input.attemptTokenId);
  if (!token) {
    throw attemptTokenNotFoundError();
  }
  if (token.userId !== userId) {
    throw tokenUserMismatchError();
  }
  if (token.drawId !== draw.id) {
    throw tokenDrawMismatchError();
  }
  if (token.status === "revoked") {
    throw tokenRevokedError();
  }
  if (token.status === "expired") {
    throw tokenExpiredError();
  }
  if (token.status === "consumed") {
    const existingGuess = await guessesRepository.findGuessByTokenId(
      input.attemptTokenId,
    );
    if (existingGuess && existingGuess.userId === userId) {
      return { guess: serializeGuessUser(existingGuess, token.source, draw) };
    }
    throw tokenAlreadyConsumedError();
  }

  await assertCanSubmitGuess(userId, draw.id, now);

  let guess;
  try {
    guess = await guessesRepository.submitGuessTransaction({
      tokenId: input.attemptTokenId,
      userId,
      drawId: draw.id,
      guessNumber: input.guessNumber,
      submittedAt: now,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const existingGuess = await guessesRepository.findGuessByTokenId(
        input.attemptTokenId,
      );
      if (existingGuess && existingGuess.userId === userId) {
        return { guess: serializeGuessUser(existingGuess, token.source, draw) };
      }
      throw guessAlreadySubmittedError();
    }
    throw error;
  }

  if (!guess) {
    return resolveTokenFailure(input.attemptTokenId, userId, draw.id);
  }

  const serialized: SubmitGuessResult = {
    guess: serializeGuessUser(guess, token.source, draw),
  };

  if (options.idempotencyKey) {
    try {
      await guessesRepository.createIdempotencyRecord({
        key: options.idempotencyKey,
        userId,
        scope: IDEMPOTENCY_SCOPES.GUESS_SUBMIT,
        resourceId: guess.id,
        responseStatus: 200,
        responseBody: serialized as unknown as Prisma.InputJsonValue,
        expiresAt: new Date(now.getTime() + IDEMPOTENCY_TTL_MS),
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const cached = await guessesRepository.findIdempotencyRecord(
          options.idempotencyKey,
          userId,
          IDEMPOTENCY_SCOPES.GUESS_SUBMIT,
        );
        if (cached) {
          return parseCachedSubmitGuess(cached.responseBody);
        }
        throw idempotencyConflictError();
      }
      throw error;
    }
  }

  return serialized;
}

export async function listMyGuesses(
  userId: string,
  drawDateUtc: string | undefined,
  now = new Date(),
) {
  const draw = await resolveDrawByDateParam(drawDateUtc, now);

  if (!draw) {
    return { guesses: [], draw: null };
  }

  const guesses = await guessesRepository.listGuessesForUserDraw(
    userId,
    draw.id,
  );

  const tokens = await attemptsRepository.listTokensForUserDraw(
    userId,
    draw.id,
  );
  const sourceByTokenId = new Map(tokens.map((t) => [t.id, t.source]));

  return {
    guesses: guesses.map((guess) =>
      serializeGuessUser(
        guess,
        sourceByTokenId.get(guess.attemptTokenId),
        draw,
      ),
    ),
    draw: {
      id: draw.id,
      dateUtc: dateUtcFromDraw(draw),
      status: draw.status,
      minNumber: draw.minNumber,
      maxNumber: draw.maxNumber,
    },
  };
}

export async function listGuessesAdmin(options: {
  drawId?: string;
  userId?: string;
  page: number;
  pageSize: number;
}) {
  const skip = (options.page - 1) * options.pageSize;
  const { guesses, total } = await guessesRepository.listGuessesAdmin({
    drawId: options.drawId,
    userId: options.userId,
    skip,
    take: options.pageSize,
  });

  return {
    guesses: guesses.map(serializeGuessAdminSafe),
    pagination: {
      page: options.page,
      pageSize: options.pageSize,
      total,
      totalPages: Math.ceil(total / options.pageSize),
    },
  };
}
