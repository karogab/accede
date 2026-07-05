import { describe, expect, it } from "vitest";
import {
  serializeAdViewSessionAdmin,
  serializeAdViewSessionUser,
  serializeSponsorCampaignAdmin,
  serializeSponsorCampaignUser,
  serializeSponsorTokenUser,
} from "./sponsor.serializer";

describe("phase4 no-secret-leak", () => {
  const forbidden = ["secretNumber", "salt", "commitHash"];

  it("sponsor user serializers never include draw secrets", () => {
    const campaign = serializeSponsorCampaignUser(
      {
        id: "s1",
        userId: "u1",
        campaignId: "c1",
        drawId: "d1",
        status: "started",
        startedAt: new Date(),
        completedAt: null,
        watchDurationMs: null,
        skipUsed: false,
        clientIpHash: "hash",
        deviceFingerprintHash: "hash",
        invalidReason: null,
        attemptTokenId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "c1",
        title: "T",
        sponsorName: "S",
        mediaType: "video",
        mediaStorageKey: null,
        mediaUrl: "https://example.com/a.mp4",
        targetUrl: "https://example.com",
        startAt: new Date(),
        endAt: new Date(),
        durationSeconds: 10,
        skippable: false,
        skippableAfterSeconds: null,
        completionRule: "full_duration",
        status: "live",
        priority: 0,
        prepaymentAmount: null,
        prepaymentCurrency: null,
        prepaymentReceivedAt: new Date(),
        prepaymentReference: "secret-ref",
        utmCampaign: null,
        createdByAdminId: "admin",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    );

    const json = JSON.stringify(campaign);
    for (const key of forbidden) {
      expect(json).not.toContain(key);
    }
    expect(json).not.toContain("prepaymentReference");
  });

  it("admin session serializer excludes draw secrets", () => {
    const payload = serializeAdViewSessionAdmin({
      id: "s1",
      userId: "u1",
      campaignId: "c1",
      drawId: "d1",
      status: "completed",
      startedAt: new Date(),
      completedAt: new Date(),
      watchDurationMs: 10000,
      skipUsed: false,
      clientIpHash: "hash",
      deviceFingerprintHash: "hash",
      invalidReason: null,
      attemptTokenId: "t1",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const json = JSON.stringify(payload);
    for (const key of forbidden) {
      expect(json).not.toContain(key);
    }
  });

  it("token serializer excludes secrets", () => {
    const json = JSON.stringify(
      serializeSponsorTokenUser({
        id: "t1",
        userId: "u1",
        drawId: "d1",
        source: "sponsor_ad",
        status: "issued",
        issuedAt: new Date(),
        consumedAt: null,
        adViewSessionId: "s1",
        guessId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );
    for (const key of forbidden) {
      expect(json).not.toContain(key);
    }
  });

  it("admin campaign serializer excludes draw secrets", () => {
    const json = JSON.stringify(
      serializeSponsorCampaignAdmin({
        id: "c1",
        title: "T",
        sponsorName: "S",
        mediaType: "video",
        mediaStorageKey: null,
        mediaUrl: "https://example.com/a.mp4",
        targetUrl: "https://example.com",
        startAt: new Date(),
        endAt: new Date(),
        durationSeconds: 10,
        skippable: false,
        skippableAfterSeconds: null,
        completionRule: "full_duration",
        status: "live",
        priority: 0,
        prepaymentAmount: null,
        prepaymentCurrency: null,
        prepaymentReceivedAt: new Date(),
        prepaymentReference: "billing-ref",
        utmCampaign: null,
        createdByAdminId: "admin",
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );
    for (const key of forbidden) {
      expect(json).not.toContain(key);
    }
  });

  it("user session serializer excludes other users and secrets", () => {
    const json = JSON.stringify(
      serializeAdViewSessionUser(
        {
          id: "s1",
          userId: "u1",
          campaignId: "c1",
          drawId: "d1",
          status: "started",
          startedAt: new Date(),
          completedAt: null,
          watchDurationMs: null,
          skipUsed: false,
          clientIpHash: "hash",
          deviceFingerprintHash: "hash",
          invalidReason: null,
          attemptTokenId: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        null,
      ),
    );
    expect(json).not.toContain("userId");
    for (const key of forbidden) {
      expect(json).not.toContain(key);
    }
  });
});
