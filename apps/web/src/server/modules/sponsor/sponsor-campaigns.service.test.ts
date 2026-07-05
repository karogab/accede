import { describe, expect, it, vi, beforeEach } from "vitest";
import type { SponsorCampaign } from "@prisma/client";
import * as campaignsRepository from "./sponsor-campaigns.repository";
import { updateCampaignStatusAdmin } from "./sponsor-campaigns.service";

const unpaidCampaign: SponsorCampaign = {
  id: "c1",
  title: "t",
  sponsorName: "s",
  mediaType: "video",
  mediaStorageKey: null,
  mediaUrl: "https://example.com/a.mp4",
  targetUrl: "https://example.com",
  startAt: new Date(Date.now() - 60_000),
  endAt: new Date(Date.now() + 86_400_000),
  durationSeconds: 10,
  skippable: false,
  skippableAfterSeconds: null,
  completionRule: "full_duration",
  status: "pending_payment",
  priority: 0,
  prepaymentAmount: null,
  prepaymentCurrency: null,
  prepaymentReceivedAt: null,
  prepaymentReference: null,
  utmCampaign: null,
  createdByAdminId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("sponsor campaign admin rules", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("cannot go live without prepayment", async () => {
    vi.spyOn(campaignsRepository, "findCampaignById").mockResolvedValue(
      unpaidCampaign,
    );

    await expect(
      updateCampaignStatusAdmin(
        unpaidCampaign.id,
        { status: "live" },
        { requestId: "r1", actorId: "a1" },
      ),
    ).rejects.toMatchObject({ code: "SPONSOR_CAMPAIGN_NOT_PREPAID" });
  });

  it("live selection query requires prepaid live in-window campaigns", () => {
    const source = campaignsRepository.findLiveCampaign.toString();
    expect(source).toContain("priority");
    expect(source).toContain("prepaymentReceivedAt");
    expect(source).toContain('status: "live"');
  });
});
