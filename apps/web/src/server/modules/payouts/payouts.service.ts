import type { AuditActorType, PayoutRequest, Prisma, Winner } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import { prisma } from "../../db/prisma";
import { createAuditLog } from "../../audit/audit-log.service";
import { getPayoutMinimumThreshold } from "../../config/env";
import { winnerNotFoundError } from "../winners/winners.errors";
import * as winnersRepository from "../winners/winners.repository";
import { addDays, KYC_WINDOW_DAYS, WINNER_RESPONSE_WINDOW_DAYS } from "./payouts.constants";
import {
  payoutInvalidStateError,
  payoutNetBelowThresholdError,
  payoutNotApprovedError,
  payoutNotFoundError,
  payoutNotOwnedError,
  winnerAlreadyFinalizedError,
} from "./payouts.errors";
import { computeNetPayout } from "./payouts.net";
import * as payoutsRepository from "./payouts.repository";
import type {
  AdminPayoutListQuery,
  PayoutDeductionsInput,
  PayoutMarkPaidInput,
  PayoutRejectInput,
  WinnerForfeitInput,
} from "./payouts.schemas";
import { serializePayoutAdmin, serializePayoutUser } from "./payouts.serializer";

export interface PayoutMutationContext {
  requestId: string;
  actorType: AuditActorType;
  actorId?: string | null;
  ipHash?: string | null;
}

interface AuditParams {
  action: string;
  entityType: string;
  entityId: string;
  before?: Prisma.InputJsonObject | null;
  after?: Prisma.InputJsonObject | null;
}

async function audit(
  context: PayoutMutationContext,
  params: AuditParams,
): Promise<void> {
  await createAuditLog({
    actorType: context.actorType,
    actorId: context.actorId ?? null,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    beforeState: params.before ?? undefined,
    afterState: params.after ?? undefined,
    ipHash: context.ipHash ?? null,
    requestId: context.requestId,
  });
}

function payoutAuditState(payout: PayoutRequest): Prisma.InputJsonObject {
  return {
    id: payout.id,
    status: payout.status,
    netAmount: payout.netAmount?.toString() ?? null,
    winnerId: payout.winnerId,
  };
}

async function requireWinner(winnerId: string): Promise<Winner> {
  const winner = await winnersRepository.findWinnerById(winnerId);
  if (!winner) {
    throw winnerNotFoundError();
  }
  return winner;
}

export async function notifyWinner(
  winnerId: string,
  context: PayoutMutationContext,
  now = new Date(),
) {
  const winner = await requireWinner(winnerId);
  if (winner.status === "forfeited" || winner.status === "confirmed") {
    throw winnerAlreadyFinalizedError();
  }

  const existing = await payoutsRepository.findPayoutByWinnerId(winnerId);
  const deadline = addDays(now, WINNER_RESPONSE_WINDOW_DAYS);

  const payout =
    existing ??
    (await payoutsRepository.createPayoutRequest({
      winnerId,
      userId: winner.userId,
      drawId: winner.drawId,
      status: "pending_winner_response",
      grossAmount: winner.grossShareAmount,
      currency: winner.grossShareCurrency,
      winnerResponseDeadlineAt: deadline,
    }));

  await prisma.winner.update({
    where: { id: winnerId },
    data: { status: "notified", notifiedAt: now, responseDeadlineAt: deadline },
  });

  await audit(context, {
    action: "winner.notify",
    entityType: "winner",
    entityId: winnerId,
    after: { winnerStatus: "notified", payoutId: payout.id },
  });

  return serializePayoutAdmin(payout);
}

export async function markWinnerResponded(
  winnerId: string,
  context: PayoutMutationContext,
  now = new Date(),
) {
  await requireWinner(winnerId);
  const payout = await payoutsRepository.findPayoutByWinnerId(winnerId);
  if (!payout) {
    throw payoutNotFoundError();
  }
  if (payout.status !== "pending_winner_response") {
    if (payout.status === "pending_kyc") {
      return serializePayoutAdmin(payout);
    }
    throw payoutInvalidStateError(
      "Winner response can only be recorded while awaiting response.",
    );
  }

  const updated = await payoutsRepository.updatePayoutRequest(payout.id, {
    status: "pending_kyc",
    respondedAt: now,
    kycDeadlineAt: addDays(now, KYC_WINDOW_DAYS),
  });

  await audit(context, {
    action: "payout.mark_responded",
    entityType: "payout_request",
    entityId: payout.id,
    before: payoutAuditState(payout),
    after: payoutAuditState(updated),
  });
  return serializePayoutAdmin(updated);
}

export async function markKycSubmittedAdmin(
  payoutId: string,
  context: PayoutMutationContext,
  now = new Date(),
) {
  const payout = await requirePayout(payoutId);
  if (payout.status !== "pending_kyc" && payout.status !== "winner_responded") {
    if (payout.status === "kyc_submitted") {
      return serializePayoutAdmin(payout);
    }
    throw payoutInvalidStateError("Payout is not awaiting KYC submission.");
  }

  const updated = await payoutsRepository.updatePayoutRequest(payout.id, {
    status: "kyc_submitted",
    kycSubmittedAt: now,
  });
  await audit(context, {
    action: "payout.mark_kyc_submitted",
    entityType: "payout_request",
    entityId: payout.id,
    before: payoutAuditState(payout),
    after: payoutAuditState(updated),
  });
  return serializePayoutAdmin(updated);
}

async function requirePayout(payoutId: string): Promise<PayoutRequest> {
  const payout = await payoutsRepository.findPayoutById(payoutId);
  if (!payout) {
    throw payoutNotFoundError();
  }
  return payout;
}

const TERMINAL_STATUSES = new Set([
  "paid",
  "rejected",
  "forfeited",
  "expired",
]);

export async function setPayoutDeductions(
  payoutId: string,
  input: PayoutDeductionsInput,
  context: PayoutMutationContext,
) {
  const payout = await requirePayout(payoutId);
  if (TERMINAL_STATUSES.has(payout.status)) {
    throw payoutInvalidStateError("Payout is in a terminal state.");
  }

  const grossAmount =
    input.grossAmount ?? payout.grossAmount?.toString() ?? null;
  const threshold =
    input.minimumThreshold ??
    payout.minimumThreshold?.toString() ??
    getPayoutMinimumThreshold();

  const result = computeNetPayout({
    grossAmount,
    taxWithholding: input.taxWithholding ?? payout.taxWithholding,
    fees: input.fees ?? payout.fees,
    conversionCost: input.conversionCost ?? payout.conversionCost,
    otherDeductions: input.otherDeductions ?? payout.otherDeductions,
    minimumThreshold: threshold,
  });

  const nextStatus = result.isPayable ? "under_review" : "zero_net";
  const updated = await payoutsRepository.updatePayoutRequest(payout.id, {
    grossAmount: grossAmount === null ? null : new Decimal(grossAmount),
    taxWithholding:
      input.taxWithholding !== undefined
        ? new Decimal(input.taxWithholding)
        : undefined,
    fees: input.fees !== undefined ? new Decimal(input.fees) : undefined,
    conversionCost:
      input.conversionCost !== undefined
        ? new Decimal(input.conversionCost)
        : undefined,
    otherDeductions:
      input.otherDeductions !== undefined
        ? new Decimal(input.otherDeductions)
        : undefined,
    currency: input.currency ?? payout.currency ?? undefined,
    minimumThreshold: threshold === null ? null : new Decimal(threshold),
    netAmount: result.net,
    status: nextStatus,
    internalNotes: input.internalNotes ?? payout.internalNotes ?? undefined,
  });

  await audit(context, {
    action: "payout.deductions",
    entityType: "payout_request",
    entityId: payout.id,
    before: payoutAuditState(payout),
    after: {
      ...payoutAuditState(updated),
      belowThreshold: result.belowThreshold,
      zeroOrNegative: result.zeroOrNegative,
    },
  });
  return serializePayoutAdmin(updated);
}

export async function approvePayout(
  payoutId: string,
  context: PayoutMutationContext,
  now = new Date(),
) {
  const payout = await requirePayout(payoutId);
  if (payout.status !== "under_review" && payout.status !== "kyc_submitted") {
    throw payoutInvalidStateError(
      "Payout must be under review or have KYC submitted before approval.",
    );
  }

  const result = computeNetPayout({
    grossAmount: payout.grossAmount,
    taxWithholding: payout.taxWithholding,
    fees: payout.fees,
    conversionCost: payout.conversionCost,
    otherDeductions: payout.otherDeductions,
    minimumThreshold: payout.minimumThreshold,
  });
  if (!result.isPayable) {
    throw payoutNetBelowThresholdError();
  }

  const updated = await payoutsRepository.updatePayoutRequest(payout.id, {
    status: "approved",
    approvedAt: now,
    reviewedAt: now,
    reviewedByAdminId: context.actorId ?? null,
    netAmount: result.net,
  });
  await audit(context, {
    action: "payout.approve",
    entityType: "payout_request",
    entityId: payout.id,
    before: payoutAuditState(payout),
    after: payoutAuditState(updated),
  });
  return serializePayoutAdmin(updated);
}

export async function markPayoutPaid(
  payoutId: string,
  input: PayoutMarkPaidInput,
  context: PayoutMutationContext,
  now = new Date(),
) {
  const payout = await requirePayout(payoutId);
  if (payout.status !== "approved") {
    throw payoutNotApprovedError();
  }

  const updated = await payoutsRepository.updatePayoutRequest(payout.id, {
    status: "paid",
    paidAt: now,
    paidReference: input.paidReference,
    internalNotes: input.internalNotes ?? payout.internalNotes ?? undefined,
  });

  await prisma.winner.update({
    where: { id: payout.winnerId },
    data: { status: "confirmed" },
  });

  await audit(context, {
    action: "payout.mark_paid",
    entityType: "payout_request",
    entityId: payout.id,
    before: payoutAuditState(payout),
    after: payoutAuditState(updated),
  });
  return serializePayoutAdmin(updated);
}

export async function rejectPayout(
  payoutId: string,
  input: PayoutRejectInput,
  context: PayoutMutationContext,
  now = new Date(),
) {
  const payout = await requirePayout(payoutId);
  if (payout.status === "paid") {
    throw payoutInvalidStateError("A paid payout cannot be rejected.");
  }

  await payoutsRepository.updatePayoutRequest(payout.id, {
    rejectionReason: input.rejectionReason,
    reviewedAt: now,
    reviewedByAdminId: context.actorId ?? null,
    internalNotes: input.internalNotes ?? payout.internalNotes ?? undefined,
  });

  let promotedWinnerId: string | null = null;
  if (input.forfeit) {
    const promotion = await payoutsRepository.forfeitWinnerAndPromote({
      winnerId: payout.winnerId,
      payoutStatus: "rejected",
      now,
    });
    promotedWinnerId = promotion.promotedWinner?.id ?? null;
  } else {
    await payoutsRepository.updatePayoutRequest(payout.id, {
      status: "rejected",
    });
  }

  await audit(context, {
    action: "payout.reject",
    entityType: "payout_request",
    entityId: payout.id,
    before: payoutAuditState(payout),
    after: { status: "rejected", forfeited: input.forfeit, promotedWinnerId },
  });

  const fresh = await requirePayout(payoutId);
  return { payout: serializePayoutAdmin(fresh), promotedWinnerId };
}

export async function forfeitWinner(
  winnerId: string,
  input: WinnerForfeitInput,
  context: PayoutMutationContext,
  now = new Date(),
) {
  const winner = await requireWinner(winnerId);
  if (winner.status === "forfeited" || winner.status === "confirmed") {
    throw winnerAlreadyFinalizedError();
  }

  const promotion = await payoutsRepository.forfeitWinnerAndPromote({
    winnerId,
    payoutStatus: "forfeited",
    now,
  });

  const existingPayout = await payoutsRepository.findPayoutByWinnerId(winnerId);
  if (existingPayout) {
    await payoutsRepository.updatePayoutRequest(existingPayout.id, {
      rejectionReason: input.reason,
      internalNotes: input.internalNotes ?? existingPayout.internalNotes ?? undefined,
    });
  }

  await audit(context, {
    action: "winner.forfeit",
    entityType: "winner",
    entityId: winnerId,
    after: {
      reason: input.reason,
      promotedWinnerId: promotion.promotedWinner?.id ?? null,
    },
  });

  return {
    winnerId,
    promotedWinnerId: promotion.promotedWinner?.id ?? null,
  };
}

export async function getAdminPayouts(query: AdminPayoutListQuery) {
  const skip = (query.page - 1) * query.pageSize;
  const { payouts, total } = await payoutsRepository.listPayoutsAdmin({
    status: query.status,
    userId: query.userId,
    drawId: query.drawId,
    skip,
    take: query.pageSize,
  });
  return {
    payouts: payouts.map(serializePayoutAdmin),
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.ceil(total / query.pageSize),
    },
  };
}

export async function getAdminPayoutById(id: string) {
  const payout = await requirePayout(id);
  return serializePayoutAdmin(payout);
}

export async function getUserPayouts(userId: string) {
  const payouts = await payoutsRepository.listUserPayouts(userId);
  return { payouts: payouts.map(serializePayoutUser) };
}

export async function respondToPayoutAsUser(
  payoutId: string,
  userId: string,
  context: PayoutMutationContext,
  now = new Date(),
) {
  const payout = await requirePayout(payoutId);
  if (payout.userId !== userId) {
    throw payoutNotOwnedError();
  }
  if (payout.status !== "pending_winner_response") {
    if (payout.status === "pending_kyc") {
      return serializePayoutUser(payout);
    }
    throw payoutInvalidStateError("This payout is not awaiting your response.");
  }

  const updated = await payoutsRepository.updatePayoutRequest(payout.id, {
    status: "pending_kyc",
    respondedAt: now,
    kycDeadlineAt: addDays(now, KYC_WINDOW_DAYS),
  });
  await audit(context, {
    action: "payout.user_responded",
    entityType: "payout_request",
    entityId: payout.id,
    after: { status: updated.status },
  });
  return serializePayoutUser(updated);
}

export async function markKycSubmittedAsUser(
  payoutId: string,
  userId: string,
  context: PayoutMutationContext,
  now = new Date(),
) {
  const payout = await requirePayout(payoutId);
  if (payout.userId !== userId) {
    throw payoutNotOwnedError();
  }
  if (payout.status !== "pending_kyc") {
    if (payout.status === "kyc_submitted") {
      return serializePayoutUser(payout);
    }
    throw payoutInvalidStateError("This payout is not awaiting KYC.");
  }

  const updated = await payoutsRepository.updatePayoutRequest(payout.id, {
    status: "kyc_submitted",
    kycSubmittedAt: now,
  });
  await audit(context, {
    action: "payout.user_kyc_submitted",
    entityType: "payout_request",
    entityId: payout.id,
    after: { status: updated.status },
  });
  return serializePayoutUser(updated);
}

export async function expireWinnerResponses(
  context: PayoutMutationContext,
  now = new Date(),
) {
  const expired = await payoutsRepository.findExpiredWinnerResponses(now);
  let promotedCount = 0;
  for (const payout of expired) {
    const promotion = await payoutsRepository.forfeitWinnerAndPromote({
      winnerId: payout.winnerId,
      payoutStatus: "expired",
      now,
    });
    if (promotion.promotedWinner) {
      promotedCount += 1;
    }
    await audit(context, {
      action: "payout.expire_winner_response",
      entityType: "payout_request",
      entityId: payout.id,
      after: { promotedWinnerId: promotion.promotedWinner?.id ?? null },
    });
  }
  return { expiredCount: expired.length, promotedCount };
}

export async function expireKycDeadlines(
  context: PayoutMutationContext,
  now = new Date(),
) {
  const expired = await payoutsRepository.findExpiredKycDeadlines(now);
  let promotedCount = 0;
  for (const payout of expired) {
    const promotion = await payoutsRepository.forfeitWinnerAndPromote({
      winnerId: payout.winnerId,
      payoutStatus: "expired",
      now,
    });
    if (promotion.promotedWinner) {
      promotedCount += 1;
    }
    await audit(context, {
      action: "payout.expire_kyc_deadline",
      entityType: "payout_request",
      entityId: payout.id,
      after: { promotedWinnerId: promotion.promotedWinner?.id ?? null },
    });
  }
  return { expiredCount: expired.length, promotedCount };
}
