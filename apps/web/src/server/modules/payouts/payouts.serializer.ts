import type { PayoutRequest } from "@prisma/client";

function decToString(value: PayoutRequest["grossAmount"]): string | null {
  return value === null || value === undefined ? null : value.toString();
}

function iso(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

export interface PayoutAdminResponse {
  id: string;
  winnerId: string;
  userId: string;
  drawId: string;
  status: string;
  grossAmount: string | null;
  taxWithholding: string;
  fees: string;
  conversionCost: string;
  otherDeductions: string;
  netAmount: string | null;
  currency: string | null;
  minimumThreshold: string | null;
  winnerResponseDeadlineAt: string | null;
  kycDeadlineAt: string | null;
  respondedAt: string | null;
  kycSubmittedAt: string | null;
  reviewedAt: string | null;
  reviewedByAdminId: string | null;
  approvedAt: string | null;
  paidAt: string | null;
  paidReference: string | null;
  rejectionReason: string | null;
  internalNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export function serializePayoutAdmin(payout: PayoutRequest): PayoutAdminResponse {
  return {
    id: payout.id,
    winnerId: payout.winnerId,
    userId: payout.userId,
    drawId: payout.drawId,
    status: payout.status,
    grossAmount: decToString(payout.grossAmount),
    taxWithholding: payout.taxWithholding.toString(),
    fees: payout.fees.toString(),
    conversionCost: payout.conversionCost.toString(),
    otherDeductions: payout.otherDeductions.toString(),
    netAmount: decToString(payout.netAmount),
    currency: payout.currency,
    minimumThreshold: decToString(payout.minimumThreshold),
    winnerResponseDeadlineAt: iso(payout.winnerResponseDeadlineAt),
    kycDeadlineAt: iso(payout.kycDeadlineAt),
    respondedAt: iso(payout.respondedAt),
    kycSubmittedAt: iso(payout.kycSubmittedAt),
    reviewedAt: iso(payout.reviewedAt),
    reviewedByAdminId: payout.reviewedByAdminId,
    approvedAt: iso(payout.approvedAt),
    paidAt: iso(payout.paidAt),
    paidReference: payout.paidReference,
    rejectionReason: payout.rejectionReason,
    internalNotes: payout.internalNotes,
    createdAt: payout.createdAt.toISOString(),
    updatedAt: payout.updatedAt.toISOString(),
  };
}

export interface PayoutUserResponse {
  id: string;
  drawId: string;
  status: string;
  grossAmount: string | null;
  netAmount: string | null;
  currency: string | null;
  winnerResponseDeadlineAt: string | null;
  kycDeadlineAt: string | null;
  respondedAt: string | null;
  kycSubmittedAt: string | null;
  paidAt: string | null;
  isPayable: boolean;
  statusMessage: string;
}

const USER_STATUS_MESSAGES: Record<string, string> = {
  pending_winner_response: "Please confirm you want to claim your prize.",
  winner_responded: "Response received. Please complete identity verification.",
  pending_kyc: "Please complete identity verification (KYC).",
  kyc_submitted: "Your documents are being reviewed.",
  under_review: "Your payout is under review.",
  approved: "Your payout has been approved and is awaiting payment.",
  paid: "Your payout has been paid.",
  rejected: "Your payout was not approved.",
  expired: "The response window expired.",
  forfeited: "This prize was forfeited.",
  zero_net:
    "After deductions, the net amount is below the minimum payable threshold.",
};

export function serializePayoutUser(payout: PayoutRequest): PayoutUserResponse {
  return {
    id: payout.id,
    drawId: payout.drawId,
    status: payout.status,
    grossAmount: decToString(payout.grossAmount),
    netAmount: decToString(payout.netAmount),
    currency: payout.currency,
    winnerResponseDeadlineAt: iso(payout.winnerResponseDeadlineAt),
    kycDeadlineAt: iso(payout.kycDeadlineAt),
    respondedAt: iso(payout.respondedAt),
    kycSubmittedAt: iso(payout.kycSubmittedAt),
    paidAt: iso(payout.paidAt),
    isPayable: payout.status !== "zero_net" && payout.status !== "rejected" &&
      payout.status !== "forfeited" && payout.status !== "expired",
    statusMessage: USER_STATUS_MESSAGES[payout.status] ?? "",
  };
}
