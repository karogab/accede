import { describe, expect, it } from "vitest";
import type { AdViewSession, AttemptToken, SponsorCampaign } from "@prisma/client";
import {
  serializeAdViewSessionAdmin,
  serializeAdViewSessionUser,
  serializeSponsorCampaignAdmin,
  serializeSponsorCampaignUser,
  serializeSponsorTokenUser,
} from "./sponsor.serializer";

const campaign = {
  id: "campaign-1",
  title: "Test Campaign",
  sponsorName: "Acme",
  mediaType: "video",
  mediaStorageKey: null,
  mediaUrl: "https://cdn.example.com/ad.mp4",
  targetUrl: "https://example.com",
  startAt: new Date("2026-07-05T00:00:00.000Z"),
  endAt: new Date("2026-07-06T00:00:00.000Z"),
  durationSeconds: 15,
  skippable: true,
  skippableAfterSeconds: 5,
  completionRule: "full_duration",
  status: "live",
  priority: 10,
  prepaymentAmount: null,
  prepaymentCurrency: null,
  prepaymentReceivedAt: new Date("2026-07-04T00:00:00.000Z"),
  prepaymentReference: "ref-secret",
  utmCampaign: "test",
  createdByAdminId: "admin-1",
  createdAt: new Date("2026-07-04T00:00:00.000Z"),
  updatedAt: new Date("2026-07-04T00:00:00.000Z"),
} satisfies SponsorCampaign;

const session = {
  id: "session-1",
  userId: "user-1",
  campaignId: campaign.id,
  drawId: "draw-1",
  status: "started",
  startedAt: new Date("2026-07-05T12:00:00.000Z"),
  completedAt: null,
  watchDurationMs: null,
  skipUsed: false,
  clientIpHash: "ip-hash",
  deviceFingerprintHash: "fp-hash",
  invalidReason: null,
  attemptTokenId: null,
  createdAt: new Date("2026-07-05T12:00:00.000Z"),
  updatedAt: new Date("2026-07-05T12:00:00.000Z"),
} satisfies AdViewSession;

const token = {
  id: "token-1",
  userId: "user-1",
  drawId: "draw-1",
  source: "sponsor_ad",
  status: "issued",
  issuedAt: new Date("2026-07-05T12:01:00.000Z"),
  consumedAt: null,
  adViewSessionId: session.id,
  guessId: null,
  createdAt: new Date("2026-07-05T12:01:00.000Z"),
  updatedAt: new Date("2026-07-05T12:01:00.000Z"),
} satisfies AttemptToken;

describe("sponsor serializers", () => {
  it("user campaign payload omits billing and admin fields", () => {
    const payload = serializeSponsorCampaignUser(session, campaign);
    expect(payload).toMatchObject({
      sessionId: session.id,
      campaignId: campaign.id,
      title: campaign.title,
      mediaUrl: campaign.mediaUrl,
    });
    expect(JSON.stringify(payload)).not.toContain("prepayment");
    expect(JSON.stringify(payload)).not.toContain("ref-secret");
    expect(JSON.stringify(payload)).not.toContain("secretNumber");
    expect(JSON.stringify(payload)).not.toContain("salt");
  });

  it("admin campaign payload includes billing fields", () => {
    const payload = serializeSponsorCampaignAdmin(campaign);
    expect(payload.prepaymentReference).toBe("ref-secret");
    expect(JSON.stringify(payload)).not.toContain("secretNumber");
  });

  it("admin campaign payload hides billing when includeBilling is false", () => {
    const payload = serializeSponsorCampaignAdmin(campaign, {
      includeBilling: false,
    });
    expect(payload.prepaymentReference).toBeNull();
    expect(payload.prepaymentReceivedAt).toBeNull();
    expect(payload.prepaymentAmount).toBeNull();
    expect(payload.prepaymentCurrency).toBeNull();
    expect(JSON.stringify(payload)).not.toContain("ref-secret");
    expect(payload.title).toBe(campaign.title);
  });

  it("user session payload omits fraud hashes", () => {
    const payload = serializeAdViewSessionUser(session, token);
    expect(payload.token?.source).toBe("sponsor_ad");
    expect(JSON.stringify(payload)).not.toContain("clientIpHash");
    expect(JSON.stringify(payload)).not.toContain("secretNumber");
  });

  it("admin session payload includes operational fields but no draw secrets", () => {
    const payload = serializeAdViewSessionAdmin(session);
    expect(payload.clientIpHash).toBe("ip-hash");
    expect(JSON.stringify(payload)).not.toContain("secretNumber");
    expect(JSON.stringify(payload)).not.toContain("salt");
  });

  it("sponsor token user payload is safe", () => {
    const payload = serializeSponsorTokenUser(token);
    expect(payload.source).toBe("sponsor_ad");
    expect(JSON.stringify(payload)).not.toContain("secretNumber");
  });
});
