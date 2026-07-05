import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PayoutRequest, Winner } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import { ERROR_CODES } from "@accede/shared";

vi.mock("../../db/prisma", () => ({
  prisma: { winner: { update: vi.fn().mockResolvedValue({}) } },
}));
vi.mock("../../audit/audit-log.service", () => ({
  createAuditLog: vi.fn().mockResolvedValue({}),
}));
vi.mock("../../config/env", () => ({
  getPayoutMinimumThreshold: vi.fn(() => "1.00"),
}));
vi.mock("../winners/winners.repository", () => ({
  findWinnerById: vi.fn(),
}));
vi.mock("./payouts.repository", () => ({
  findPayoutById: vi.fn(),
  findPayoutByWinnerId: vi.fn(),
  createPayoutRequest: vi.fn(),
  updatePayoutRequest: vi.fn(),
  listPayoutsAdmin: vi.fn(),
  listUserPayouts: vi.fn(),
  findExpiredWinnerResponses: vi.fn(),
  findExpiredKycDeadlines: vi.fn(),
  forfeitWinnerAndPromote: vi.fn(),
}));

import * as winnersRepository from "../winners/winners.repository";
import * as repo from "./payouts.repository";
import {
  approvePayout,
  expireWinnerResponses,
  forfeitWinner,
  markPayoutPaid,
  markWinnerResponded,
  notifyWinner,
  rejectPayout,
  respondToPayoutAsUser,
  setPayoutDeductions,
} from "./payouts.service";

const ctx = { requestId: "req-1", actorType: "admin" as const, actorId: "admin-1" };
const userCtx = { requestId: "req-1", actorType: "user" as const, actorId: "user-1" };
const NOW = new Date("2026-07-06T00:00:00.000Z");

function winner(overrides: Partial<Winner> = {}): Winner {
  return {
    id: "winner-1",
    drawId: "draw-1",
    guessId: "guess-1",
    userId: "user-1",
    rank: 1,
    absoluteDelta: 0,
    grossShareAmount: new Decimal("100.00"),
    grossShareCurrency: "USD",
    status: "pending_review",
    notifiedAt: null,
    responseDeadlineAt: null,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function payout(overrides: Partial<PayoutRequest> = {}): PayoutRequest {
  return {
    id: "payout-1",
    winnerId: "winner-1",
    userId: "user-1",
    drawId: "draw-1",
    status: "pending_winner_response",
    grossAmount: new Decimal("100.00"),
    taxWithholding: new Decimal(0),
    fees: new Decimal(0),
    conversionCost: new Decimal(0),
    otherDeductions: new Decimal(0),
    netAmount: null,
    currency: "USD",
    minimumThreshold: new Decimal("1.00"),
    winnerResponseDeadlineAt: null,
    kycDeadlineAt: null,
    respondedAt: null,
    kycSubmittedAt: null,
    reviewedAt: null,
    reviewedByAdminId: null,
    approvedAt: null,
    paidAt: null,
    paidReference: null,
    rejectionReason: null,
    internalNotes: null,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function applyUpdate(data: unknown): PayoutRequest {
  const entries = Object.entries(data as Record<string, unknown>).filter(
    ([, value]) => value !== undefined,
  );
  return payout(Object.fromEntries(entries) as Partial<PayoutRequest>);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("notifyWinner", () => {
  it("creates a payout request with a 7-day response deadline", async () => {
    vi.mocked(winnersRepository.findWinnerById).mockResolvedValue(winner());
    vi.mocked(repo.findPayoutByWinnerId).mockResolvedValue(null);
    vi.mocked(repo.createPayoutRequest).mockResolvedValue(
      payout({ winnerResponseDeadlineAt: new Date("2026-07-13T00:00:00.000Z") }),
    );

    const result = await notifyWinner("winner-1", ctx, NOW);
    expect(result.status).toBe("pending_winner_response");
    const arg = vi.mocked(repo.createPayoutRequest).mock.calls[0]![0] as {
      status: string;
      winnerResponseDeadlineAt: Date;
    };
    expect(arg.status).toBe("pending_winner_response");
    expect(arg.winnerResponseDeadlineAt.toISOString()).toBe(
      "2026-07-13T00:00:00.000Z",
    );
  });

  it("rejects notifying a finalized winner", async () => {
    vi.mocked(winnersRepository.findWinnerById).mockResolvedValue(
      winner({ status: "confirmed" }),
    );
    await expect(notifyWinner("winner-1", ctx, NOW)).rejects.toMatchObject({
      code: ERROR_CODES.WINNER_ALREADY_FINALIZED,
    });
  });
});

describe("markWinnerResponded", () => {
  it("sets a 7-day KYC deadline and pending_kyc status", async () => {
    vi.mocked(winnersRepository.findWinnerById).mockResolvedValue(winner());
    vi.mocked(repo.findPayoutByWinnerId).mockResolvedValue(payout());
    vi.mocked(repo.updatePayoutRequest).mockResolvedValue(
      payout({ status: "pending_kyc" }),
    );

    await markWinnerResponded("winner-1", ctx, NOW);
    const arg = vi.mocked(repo.updatePayoutRequest).mock.calls[0]![1] as {
      status: string;
      kycDeadlineAt: Date;
    };
    expect(arg.status).toBe("pending_kyc");
    expect(arg.kycDeadlineAt.toISOString()).toBe("2026-07-13T00:00:00.000Z");
  });
});

describe("setPayoutDeductions", () => {
  it("computes net and marks under_review when payable", async () => {
    vi.mocked(repo.findPayoutById).mockResolvedValue(payout({ status: "pending_kyc" }));
    vi.mocked(repo.updatePayoutRequest).mockImplementation(
      async (_id, data) => applyUpdate(data),
    );

    await setPayoutDeductions(
      "payout-1",
      { taxWithholding: "10.00", fees: "10.00" },
      ctx,
    );
    const arg = vi.mocked(repo.updatePayoutRequest).mock.calls[0]![1] as {
      status: string;
      netAmount: Decimal;
    };
    expect(arg.status).toBe("under_review");
    expect(arg.netAmount.toString()).toBe("80");
  });

  it("marks zero_net and does NOT cascade when net is not payable", async () => {
    vi.mocked(repo.findPayoutById).mockResolvedValue(payout({ status: "pending_kyc" }));
    vi.mocked(repo.updatePayoutRequest).mockImplementation(
      async (_id, data) => applyUpdate(data),
    );

    await setPayoutDeductions("payout-1", { fees: "100.00" }, ctx);
    const arg = vi.mocked(repo.updatePayoutRequest).mock.calls[0]![1] as {
      status: string;
    };
    expect(arg.status).toBe("zero_net");
    expect(repo.forfeitWinnerAndPromote).not.toHaveBeenCalled();
  });
});

describe("approvePayout", () => {
  it("requires an approvable state", async () => {
    vi.mocked(repo.findPayoutById).mockResolvedValue(
      payout({ status: "pending_kyc" }),
    );
    await expect(approvePayout("payout-1", ctx, NOW)).rejects.toMatchObject({
      code: ERROR_CODES.PAYOUT_INVALID_STATE,
    });
  });

  it("rejects approval when net is below threshold", async () => {
    vi.mocked(repo.findPayoutById).mockResolvedValue(
      payout({ status: "under_review", grossAmount: new Decimal("0.00") }),
    );
    await expect(approvePayout("payout-1", ctx, NOW)).rejects.toMatchObject({
      code: ERROR_CODES.PAYOUT_NET_BELOW_THRESHOLD,
    });
  });

  it("approves a payable payout", async () => {
    vi.mocked(repo.findPayoutById).mockResolvedValue(
      payout({ status: "under_review" }),
    );
    vi.mocked(repo.updatePayoutRequest).mockResolvedValue(
      payout({ status: "approved" }),
    );
    const result = await approvePayout("payout-1", ctx, NOW);
    expect(result.status).toBe("approved");
  });
});

describe("markPayoutPaid", () => {
  it("requires the payout to be approved", async () => {
    vi.mocked(repo.findPayoutById).mockResolvedValue(
      payout({ status: "under_review" }),
    );
    await expect(
      markPayoutPaid("payout-1", { paidReference: "TX-1" }, ctx, NOW),
    ).rejects.toMatchObject({ code: ERROR_CODES.PAYOUT_NOT_APPROVED });
  });

  it("marks approved payout as paid", async () => {
    vi.mocked(repo.findPayoutById).mockResolvedValue(
      payout({ status: "approved" }),
    );
    vi.mocked(repo.updatePayoutRequest).mockResolvedValue(
      payout({ status: "paid", paidReference: "TX-1" }),
    );
    const result = await markPayoutPaid(
      "payout-1",
      { paidReference: "TX-1" },
      ctx,
      NOW,
    );
    expect(result.status).toBe("paid");
  });
});

describe("rejectPayout and forfeitWinner cascade", () => {
  it("reject with forfeit promotes the next ranked participant", async () => {
    vi.mocked(repo.findPayoutById).mockResolvedValue(payout({ status: "under_review" }));
    vi.mocked(repo.updatePayoutRequest).mockResolvedValue(payout());
    vi.mocked(repo.forfeitWinnerAndPromote).mockResolvedValue({
      forfeitedWinner: winner({ status: "forfeited" }),
      promotedWinner: winner({ id: "winner-2", userId: "user-2" }),
      promotedPayout: payout({ id: "payout-2", winnerId: "winner-2" }),
    });

    const result = await rejectPayout(
      "payout-1",
      { rejectionReason: "kyc failed", forfeit: true },
      ctx,
      NOW,
    );
    expect(repo.forfeitWinnerAndPromote).toHaveBeenCalledWith(
      expect.objectContaining({ winnerId: "winner-1", payoutStatus: "rejected" }),
    );
    expect(result.promotedWinnerId).toBe("winner-2");
  });

  it("forfeitWinner promotes deterministically", async () => {
    vi.mocked(winnersRepository.findWinnerById).mockResolvedValue(winner());
    vi.mocked(repo.forfeitWinnerAndPromote).mockResolvedValue({
      forfeitedWinner: winner({ status: "forfeited" }),
      promotedWinner: winner({ id: "winner-2" }),
      promotedPayout: payout({ id: "payout-2" }),
    });
    vi.mocked(repo.findPayoutByWinnerId).mockResolvedValue(null);

    const result = await forfeitWinner(
      "winner-1",
      { reason: "unreachable" },
      ctx,
      NOW,
    );
    expect(result.promotedWinnerId).toBe("winner-2");
    expect(repo.forfeitWinnerAndPromote).toHaveBeenCalledWith(
      expect.objectContaining({ payoutStatus: "forfeited" }),
    );
  });
});

describe("user payout access", () => {
  it("rejects responding to another user's payout", async () => {
    vi.mocked(repo.findPayoutById).mockResolvedValue(
      payout({ userId: "user-other" }),
    );
    await expect(
      respondToPayoutAsUser("payout-1", "user-1", userCtx, NOW),
    ).rejects.toMatchObject({ code: ERROR_CODES.PAYOUT_NOT_OWNED });
  });

  it("allows the owner to respond and starts the KYC clock", async () => {
    vi.mocked(repo.findPayoutById).mockResolvedValue(payout());
    vi.mocked(repo.updatePayoutRequest).mockResolvedValue(
      payout({ status: "pending_kyc" }),
    );
    const result = await respondToPayoutAsUser(
      "payout-1",
      "user-1",
      userCtx,
      NOW,
    );
    expect(result.status).toBe("pending_kyc");
  });
});

describe("expireWinnerResponses cron", () => {
  it("forfeits and promotes expired winner responses idempotently", async () => {
    vi.mocked(repo.findExpiredWinnerResponses).mockResolvedValue([payout()]);
    vi.mocked(repo.forfeitWinnerAndPromote).mockResolvedValue({
      forfeitedWinner: winner({ status: "forfeited" }),
      promotedWinner: winner({ id: "winner-2" }),
      promotedPayout: payout({ id: "payout-2" }),
    });

    const result = await expireWinnerResponses(
      { requestId: "req", actorType: "system", actorId: null },
      NOW,
    );
    expect(result.expiredCount).toBe(1);
    expect(result.promotedCount).toBe(1);
    expect(repo.forfeitWinnerAndPromote).toHaveBeenCalledWith(
      expect.objectContaining({ payoutStatus: "expired" }),
    );
  });
});
