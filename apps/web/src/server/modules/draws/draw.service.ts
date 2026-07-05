import type { DailyDraw } from "@prisma/client";
import type { AuthenticatedAdmin } from "@accede/shared";
import {
  computeCommitHash,
  createDrawSchema,
  DEFAULT_MAX_NUMBER,
  DEFAULT_MIN_NUMBER,
  generateSaltHex,
  generateSecretNumber,
  type CreateDrawInput,
} from "@accede/shared";
import { createAuditLog } from "../../audit/audit-log.service";
import {
  assertTransitionAllowed,
  drawNotFoundError,
  drawAlreadyExistsError,
  drawInvalidStateError,
  drawNotRevealedError,
  drawWindowNotEndedError,
  drawWindowNotStartedError,
  hashVerificationFailedError,
} from "./draw.errors";
import {
  dateUtcFromDraw,
  getCurrentUtcDateString,
  hasDrawWindowEnded,
  hasDrawWindowStarted,
  parseDateUtc,
} from "./draw-time";
import * as drawRepository from "./draw.repository";
import {
  serializeAuditDrawState,
  serializeDrawAdminSafe,
  serializeDrawPublic,
  serializeDrawVerification,
} from "./draw.serializer";

export interface DrawActionContext {
  requestId: string;
  actorType: "admin" | "system";
  actorId?: string | null;
  ipHash?: string | null;
}

function getServerTime(now = new Date()): string {
  return now.toISOString();
}

async function writeDrawAudit(
  context: DrawActionContext,
  action: string,
  before: DailyDraw,
  after: DailyDraw,
): Promise<void> {
  await createAuditLog({
    actorType: context.actorType,
    actorId: context.actorId ?? null,
    action,
    entityType: "daily_draw",
    entityId: after.id,
    beforeState: serializeAuditDrawState(before),
    afterState: serializeAuditDrawState(after),
    ipHash: context.ipHash ?? null,
    requestId: context.requestId,
  });
}

export async function createScheduledDraw(
  input: CreateDrawInput,
  context: DrawActionContext,
) {
  const parsed = createDrawSchema.parse(input);
  const existing = await drawRepository.findDrawByDateUtc(parsed.dateUtc);
  if (existing) {
    throw drawAlreadyExistsError();
  }

  const draw = await drawRepository.createDrawRecord({
    dateUtc: parseDateUtc(parsed.dateUtc),
    minNumber: parsed.minNumber ?? DEFAULT_MIN_NUMBER,
    maxNumber: parsed.maxNumber ?? DEFAULT_MAX_NUMBER,
    status: "scheduled",
    grossPrizeAmount: parsed.grossPrizeAmount ?? null,
    grossPrizeCurrency: parsed.grossPrizeCurrency ?? null,
  });

  await createAuditLog({
    actorType: context.actorType,
    actorId: context.actorId ?? null,
    action: "draw.create",
    entityType: "daily_draw",
    entityId: draw.id,
    afterState: serializeAuditDrawState(draw),
    ipHash: context.ipHash ?? null,
    requestId: context.requestId,
  });

  return serializeDrawAdminSafe(draw);
}

export async function getCurrentDrawPublic(now = new Date()) {
  const dateUtc = getCurrentUtcDateString(now);
  const draw = await drawRepository.findDrawByDateUtc(dateUtc);
  if (!draw) {
    throw drawNotFoundError();
  }
  return serializeDrawPublic(draw, getServerTime(now));
}

export async function getDrawByDatePublic(dateUtc: string, now = new Date()) {
  const draw = await drawRepository.findDrawByDateUtc(dateUtc);
  if (!draw) {
    throw drawNotFoundError();
  }
  return serializeDrawPublic(draw, getServerTime(now));
}

export async function getDrawVerification(dateUtc: string) {
  const draw = await drawRepository.findDrawByDateUtc(dateUtc);
  if (!draw) {
    throw drawNotFoundError();
  }
  if (draw.status !== "revealed") {
    throw drawNotRevealedError();
  }
  return serializeDrawVerification(draw);
}

export async function listDrawsAdminSafe() {
  const draws = await drawRepository.listDraws();
  return draws.map(serializeDrawAdminSafe);
}

export async function commitDraw(id: string, context: DrawActionContext) {
  const draw = await drawRepository.findDrawById(id);
  if (!draw) {
    throw drawNotFoundError();
  }

  assertTransitionAllowed(draw.status, "committed");

  const secretNumber =
    draw.secretNumber ?? generateSecretNumber(draw.minNumber, draw.maxNumber);
  const salt = draw.salt ?? generateSaltHex();
  const dateUtc = dateUtcFromDraw(draw);
  const commitHash = computeCommitHash({
    drawId: draw.id,
    dateUtc,
    minNumber: draw.minNumber,
    maxNumber: draw.maxNumber,
    secretNumber,
    salt,
  });

  const updated = await drawRepository.updateDrawIfStatus(id, "scheduled", {
    status: "committed",
    secretNumber,
    salt,
    commitHash,
    commitPublishedAt: new Date(),
  });

  if (!updated) {
    throw drawInvalidStateError("Draw is not in scheduled state");
  }

  await writeDrawAudit(context, "draw.commit", draw, updated);
  return serializeDrawAdminSafe(updated);
}

export async function activateDraw(
  id: string,
  context: DrawActionContext,
  now = new Date(),
) {
  const draw = await drawRepository.findDrawById(id);
  if (!draw) {
    throw drawNotFoundError();
  }

  assertTransitionAllowed(draw.status, "active");

  if (!hasDrawWindowStarted(dateUtcFromDraw(draw), now)) {
    throw drawWindowNotStartedError();
  }

  const updated = await drawRepository.updateDrawIfStatus(id, "committed", {
    status: "active",
  });

  if (!updated) {
    throw drawInvalidStateError("Draw is not in committed state");
  }

  await writeDrawAudit(context, "draw.activate", draw, updated);
  return serializeDrawAdminSafe(updated);
}

export async function closeDraw(
  id: string,
  context: DrawActionContext,
  now = new Date(),
) {
  const draw = await drawRepository.findDrawById(id);
  if (!draw) {
    throw drawNotFoundError();
  }

  assertTransitionAllowed(draw.status, "closed");

  if (!hasDrawWindowEnded(dateUtcFromDraw(draw), now)) {
    throw drawWindowNotEndedError();
  }

  const updated = await drawRepository.updateDrawIfStatus(id, "active", {
    status: "closed",
  });

  if (!updated) {
    throw drawInvalidStateError("Draw is not in active state");
  }

  await writeDrawAudit(context, "draw.close", draw, updated);
  return serializeDrawAdminSafe(updated);
}

export async function revealDraw(
  id: string,
  context: DrawActionContext,
  now = new Date(),
) {
  const draw = await drawRepository.findDrawById(id);
  if (!draw) {
    throw drawNotFoundError();
  }

  assertTransitionAllowed(draw.status, "revealed");

  if (!hasDrawWindowEnded(dateUtcFromDraw(draw), now)) {
    throw drawWindowNotEndedError();
  }

  if (
    draw.secretNumber === null ||
    draw.salt === null ||
    draw.commitHash === null
  ) {
    throw hashVerificationFailedError();
  }

  const dateUtc = dateUtcFromDraw(draw);
  const recomputed = computeCommitHash({
    drawId: draw.id,
    dateUtc,
    minNumber: draw.minNumber,
    maxNumber: draw.maxNumber,
    secretNumber: draw.secretNumber,
    salt: draw.salt,
  });

  if (recomputed !== draw.commitHash) {
    throw hashVerificationFailedError();
  }

  const updated = await drawRepository.updateDrawIfStatus(id, "closed", {
    status: "revealed",
    revealPublishedAt: now,
  });

  if (!updated) {
    throw drawInvalidStateError("Draw is not in closed state");
  }

  await writeDrawAudit(context, "draw.reveal", draw, updated);
  return serializeDrawAdminSafe(updated);
}

export async function runActivateDueDraws(
  context: DrawActionContext,
  now = new Date(),
) {
  const draws = await drawRepository.findDrawsByStatus("committed");
  const activated = [];

  for (const draw of draws) {
    if (!hasDrawWindowStarted(dateUtcFromDraw(draw), now)) {
      continue;
    }
    const result = await activateDraw(draw.id, context, now);
    activated.push(result);
  }

  return activated;
}

export async function runCloseDueDraws(
  context: DrawActionContext,
  now = new Date(),
) {
  const draws = await drawRepository.findDrawsByStatus("active");
  const closed = [];

  for (const draw of draws) {
    if (!hasDrawWindowEnded(dateUtcFromDraw(draw), now)) {
      continue;
    }
    const result = await closeDraw(draw.id, context, now);
    closed.push(result);
  }

  return closed;
}

export async function runRevealDueDraws(
  context: DrawActionContext,
  now = new Date(),
) {
  const draws = await drawRepository.findDrawsByStatus("closed");
  const revealed = [];

  for (const draw of draws) {
    if (!hasDrawWindowEnded(dateUtcFromDraw(draw), now)) {
      continue;
    }
    const result = await revealDraw(draw.id, context, now);
    revealed.push(result);
  }

  return revealed;
}

export function adminContext(
  admin: AuthenticatedAdmin,
  requestId: string,
  ipHash?: string | null,
): DrawActionContext {
  return {
    requestId,
    actorType: "admin",
    actorId: admin.id,
    ipHash: ipHash ?? null,
  };
}

export function systemContext(requestId: string): DrawActionContext {
  return {
    requestId,
    actorType: "system",
    actorId: null,
    ipHash: null,
  };
}
