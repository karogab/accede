import { describe, expect, it } from "vitest";
import type { PayoutRequest } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import {
  serializePayoutAdmin,
  serializePayoutUser,
} from "./payouts.serializer";

const payout: PayoutRequest = {
  id: "payout-1",
  winnerId: "winner-1",
  userId: "user-1",
  drawId: "draw-1",
  status: "under_review",
  grossAmount: new Decimal("100.00"),
  taxWithholding: new Decimal("10.00"),
  fees: new Decimal("5.00"),
  conversionCost: new Decimal(0),
  otherDeductions: new Decimal(0),
  netAmount: new Decimal("85.00"),
  currency: "USD",
  minimumThreshold: new Decimal("1.00"),
  winnerResponseDeadlineAt: new Date("2026-07-13T00:00:00.000Z"),
  kycDeadlineAt: null,
  respondedAt: null,
  kycSubmittedAt: null,
  reviewedAt: null,
  reviewedByAdminId: "admin-1",
  approvedAt: null,
  paidAt: null,
  paidReference: "SECRET-REF",
  rejectionReason: null,
  internalNotes: "internal only note",
  createdAt: new Date("2026-07-06T00:00:00.000Z"),
  updatedAt: new Date("2026-07-06T00:00:00.000Z"),
};

describe("payout serializers", () => {
  it("admin payout includes internal fields", () => {
    const result = serializePayoutAdmin(payout);
    expect(result.internalNotes).toBe("internal only note");
    expect(result.reviewedByAdminId).toBe("admin-1");
    expect(result.netAmount).toBe("85");
  });

  it("user payout omits internal notes, reviewer, and payment reference", () => {
    const result = serializePayoutUser(payout);
    const json = JSON.stringify(result);
    expect(json).not.toContain("internal only note");
    expect(json).not.toContain("admin-1");
    expect(json).not.toContain("SECRET-REF");
    expect(json).not.toContain("minimumThreshold");
    expect(result.status).toBe("under_review");
    expect(result.isPayable).toBe(true);
  });

  it("user payout marks zero_net as not payable", () => {
    const result = serializePayoutUser({ ...payout, status: "zero_net" });
    expect(result.isPayable).toBe(false);
    expect(result.statusMessage).toContain("below the minimum payable");
  });
});
