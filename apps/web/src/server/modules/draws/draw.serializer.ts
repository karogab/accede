import type { DailyDraw, Prisma } from "@prisma/client";
import {
  buildCommitPayload,
  computeCommitHash,
  COMMIT_REVEAL_VERSION,
} from "@accede/shared";
import { dateUtcFromDraw } from "./draw-time";

export interface PublicDrawResponse {
  id: string;
  dateUtc: string;
  minNumber: number;
  maxNumber: number;
  status: string;
  commitHash: string | null;
  commitPublishedAt: string | null;
  revealPublishedAt: string | null;
  grossPrizeAmount: string | null;
  grossPrizeCurrency: string | null;
  serverTime: string;
  secretNumber?: number;
  salt?: string;
  verificationPayload?: string;
}

export interface AdminDrawResponse {
  id: string;
  dateUtc: string;
  minNumber: number;
  maxNumber: number;
  status: string;
  commitHash: string | null;
  commitPublishedAt: string | null;
  revealPublishedAt: string | null;
  grossPrizeAmount: string | null;
  grossPrizeCurrency: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DrawVerificationResponse {
  version: string;
  drawId: string;
  dateUtc: string;
  minNumber: number;
  maxNumber: number;
  secretNumber: number;
  salt: string;
  payload: string;
  commitHash: string;
  recomputedHash: string;
  valid: boolean;
}

function formatOptionalIso(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

function formatPrizeAmount(
  value: DailyDraw["grossPrizeAmount"],
): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value.toString();
}

export function serializeDrawPublic(
  draw: DailyDraw,
  serverTime: string,
): PublicDrawResponse {
  const response: PublicDrawResponse = {
    id: draw.id,
    dateUtc: dateUtcFromDraw(draw),
    minNumber: draw.minNumber,
    maxNumber: draw.maxNumber,
    status: draw.status,
    commitHash: draw.commitHash,
    commitPublishedAt: formatOptionalIso(draw.commitPublishedAt),
    revealPublishedAt: formatOptionalIso(draw.revealPublishedAt),
    grossPrizeAmount: formatPrizeAmount(draw.grossPrizeAmount),
    grossPrizeCurrency: draw.grossPrizeCurrency,
    serverTime,
  };

  if (draw.status !== "revealed") {
    return response;
  }

  if (
    draw.secretNumber === null ||
    draw.salt === null ||
    draw.commitHash === null
  ) {
    return response;
  }

  const dateUtc = dateUtcFromDraw(draw);
  response.secretNumber = draw.secretNumber;
  response.salt = draw.salt;
  response.verificationPayload = buildCommitPayload({
    drawId: draw.id,
    dateUtc,
    minNumber: draw.minNumber,
    maxNumber: draw.maxNumber,
    secretNumber: draw.secretNumber,
    salt: draw.salt,
  });

  return response;
}

export function serializeDrawAdminSafe(draw: DailyDraw): AdminDrawResponse {
  return {
    id: draw.id,
    dateUtc: dateUtcFromDraw(draw),
    minNumber: draw.minNumber,
    maxNumber: draw.maxNumber,
    status: draw.status,
    commitHash: draw.commitHash,
    commitPublishedAt: formatOptionalIso(draw.commitPublishedAt),
    revealPublishedAt: formatOptionalIso(draw.revealPublishedAt),
    grossPrizeAmount: formatPrizeAmount(draw.grossPrizeAmount),
    grossPrizeCurrency: draw.grossPrizeCurrency,
    createdAt: draw.createdAt.toISOString(),
    updatedAt: draw.updatedAt.toISOString(),
  };
}

export function serializeDrawVerification(
  draw: DailyDraw,
): DrawVerificationResponse {
  if (
    draw.status !== "revealed" ||
    draw.secretNumber === null ||
    draw.salt === null ||
    draw.commitHash === null
  ) {
    throw new Error("Draw is not ready for verification serialization");
  }

  const dateUtc = dateUtcFromDraw(draw);
  const input = {
    drawId: draw.id,
    dateUtc,
    minNumber: draw.minNumber,
    maxNumber: draw.maxNumber,
    secretNumber: draw.secretNumber,
    salt: draw.salt,
  };
  const payload = buildCommitPayload(input);
  const recomputedHash = computeCommitHash(input);

  return {
    version: COMMIT_REVEAL_VERSION,
    drawId: draw.id,
    dateUtc,
    minNumber: draw.minNumber,
    maxNumber: draw.maxNumber,
    secretNumber: draw.secretNumber,
    salt: draw.salt,
    payload,
    commitHash: draw.commitHash,
    recomputedHash,
    valid: recomputedHash === draw.commitHash,
  };
}

export function serializeAuditDrawState(draw: DailyDraw): Prisma.JsonObject {
  return {
    id: draw.id,
    dateUtc: dateUtcFromDraw(draw),
    minNumber: draw.minNumber,
    maxNumber: draw.maxNumber,
    status: draw.status,
    commitHash: draw.commitHash,
    commitPublishedAt: formatOptionalIso(draw.commitPublishedAt),
    revealPublishedAt: formatOptionalIso(draw.revealPublishedAt),
  };
}
