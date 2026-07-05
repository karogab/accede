import { describe, expect, it, vi, beforeEach } from "vitest";
import type { AttemptToken, DailyDraw, Jurisdiction, UserProfile } from "@prisma/client";
import { ERROR_CODES } from "@accede/shared";
import { claimFreeAttemptToken } from "../attempts/attempts.service";
import { submitGuess } from "../guesses/guesses.service";
import { startSponsorSession } from "../sponsor/sponsor-sessions.service";
import {
  assertCanParticipate,
  evaluateEligibility,
} from "./eligibility.service";
import * as eligibilityRepository from "./eligibility.repository";
import * as attemptsRepository from "../attempts/attempts.repository";
import * as drawRepository from "../draws/draw.repository";
import * as campaignsRepository from "../sponsor/sponsor-campaigns.repository";
import * as sessionsRepository from "../sponsor/sponsor-sessions.repository";

vi.mock("./eligibility.repository", () => ({
  findUserProfile: vi.fn(),
  findJurisdictionById: vi.fn(),
  findJurisdictionByCode: vi.fn(),
  findJurisdictionForProfile: vi.fn(),
  listPublishedLegalDocuments: vi.fn(),
  getLatestAcceptanceForDocument: vi.fn(),
}));

vi.mock("../attempts/attempts.repository", () => ({
  findFreeTokenForUserDraw: vi.fn(),
  createFreeToken: vi.fn(),
  findTokenById: vi.fn(),
}));

vi.mock("../draws/draw.repository", () => ({
  findDrawByDateUtc: vi.fn(),
}));

vi.mock("../sponsor/sponsor-campaigns.repository", () => ({
  findLiveCampaign: vi.fn(),
}));

vi.mock("../sponsor/sponsor-sessions.repository", () => ({
  findSponsorTokenForUserDraw: vi.fn(),
  findCompletedSessionForUserDraw: vi.fn(),
  findStartedSessionForUserDraw: vi.fn(),
  createAdViewSession: vi.fn(),
}));

vi.mock("../sponsor/sponsor.analytics", () => ({
  recordAnalyticsEvent: vi.fn(),
}));

function blockedJurisdiction(): Jurisdiction {
  return {
    id: "jurisdiction-xx",
    code: "XX",
    countryCode: "XX",
    regionCode: null,
    name: "Blocked Sponsor Region",
    status: "supported",
    participationAllowed: true,
    sponsorAdAllowed: false,
    minAge: 18,
    cashPrizeAllowed: true,
    chancePromotionAllowed: true,
    licenseRequired: false,
    licenseObtained: false,
    localRepRequired: false,
    localRepAvailable: false,
    taxSupported: true,
    payoutSupported: true,
    residentsOnly: false,
    requiredLocale: "en",
    legalDocsRequired: false,
    legalDocsAvailable: false,
    blockedReasonPublic: "Sponsor ads not supported",
    notes: null,
    effectiveFrom: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

function allowedJurisdiction(): Jurisdiction {
  return {
    ...blockedJurisdiction(),
    id: "jurisdiction-am",
    code: "AM",
    countryCode: "AM",
    name: "Armenia",
    sponsorAdAllowed: true,
  };
}

function profile(userId: string): UserProfile {
  return {
    userId,
    displayName: null,
    countryCode: "XX",
    regionCode: null,
    dateOfBirth: new Date("1990-01-01T00:00:00.000Z"),
    residencyCountryCode: "XX",
    residencyDeclaredAt: null,
    jurisdictionId: null,
    kycStatus: "none",
    kycReviewedAt: null,
    payoutBlockedReason: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

function activeDraw(): DailyDraw {
  const now = new Date();
  return {
    id: "draw-id",
    dateUtc: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())),
    minNumber: 1,
    maxNumber: 10000,
    status: "active",
    commitHash: "hash",
    secretNumber: 42,
    salt: "salt",
    grossPrizeAmount: null,
    grossPrizeCurrency: null,
    commitPublishedAt: new Date(),
    revealPublishedAt: null,
    winnerComputedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

function issuedToken(userId: string, drawId: string): AttemptToken {
  return {
    id: "token-id",
    userId,
    drawId,
    source: "free",
    status: "issued",
    issuedAt: new Date(),
    consumedAt: null,
    adViewSessionId: null,
    guessId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

describe("MVP sponsor-blocked jurisdiction play paths", () => {
  const userId = "user-blocked";

  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(eligibilityRepository.findUserProfile).mockResolvedValue(
      profile(userId),
    );
    vi.mocked(eligibilityRepository.findJurisdictionByCode).mockResolvedValue(
      blockedJurisdiction(),
    );
    vi.mocked(eligibilityRepository.listPublishedLegalDocuments).mockResolvedValue(
      [],
    );
    vi.mocked(drawRepository.findDrawByDateUtc).mockResolvedValue(activeDraw());
    vi.mocked(attemptsRepository.findFreeTokenForUserDraw).mockResolvedValue(null);
    vi.mocked(sessionsRepository.findSponsorTokenForUserDraw).mockResolvedValue(
      null,
    );
    vi.mocked(sessionsRepository.findCompletedSessionForUserDraw).mockResolvedValue(
      null,
    );
    vi.mocked(sessionsRepository.findStartedSessionForUserDraw).mockResolvedValue(
      null,
    );
  });

  it("evaluateEligibility blocks sponsor-blocked jurisdiction", async () => {
    const result = await evaluateEligibility(userId, {
      countryCode: "XX",
      regionCode: null,
      dateOfBirth: new Date("1990-01-01T00:00:00.000Z"),
      residencyCountryCode: "XX",
      jurisdictionId: null,
    });

    expect(result.allowed).toBe(false);
    expect(result.code).toBe("ELIGIBILITY_SPONSOR_AD_UNSUPPORTED");
  });

  it("assertCanParticipate throws for sponsor-blocked jurisdiction", async () => {
    await expect(assertCanParticipate(userId)).rejects.toMatchObject({
      code: ERROR_CODES.ELIGIBILITY_SPONSOR_AD_UNSUPPORTED,
    });
  });

  it("free token claim is blocked", async () => {
    await expect(claimFreeAttemptToken(userId)).rejects.toMatchObject({
      code: ERROR_CODES.ELIGIBILITY_SPONSOR_AD_UNSUPPORTED,
    });
    expect(attemptsRepository.createFreeToken).not.toHaveBeenCalled();
  });

  it("guess submit is blocked before token consume", async () => {
    const draw = activeDraw();
    const token = issuedToken(userId, draw.id);
    vi.mocked(attemptsRepository.findTokenById).mockResolvedValue(token);

    await expect(
      submitGuess(userId, { attemptTokenId: token.id, guessNumber: 100 }),
    ).rejects.toMatchObject({
      code: ERROR_CODES.ELIGIBILITY_SPONSOR_AD_UNSUPPORTED,
    });
    expect(token.status).toBe("issued");
  });

  it("sponsor session start is blocked", async () => {
    await expect(startSponsorSession(userId, {})).rejects.toMatchObject({
      code: ERROR_CODES.ELIGIBILITY_SPONSOR_AD_UNSUPPORTED,
    });
    expect(sessionsRepository.createAdViewSession).not.toHaveBeenCalled();
  });
});

describe("supported jurisdiction regression", () => {
  const userId = "user-allowed";

  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(eligibilityRepository.findUserProfile).mockResolvedValue({
      ...profile(userId),
      countryCode: "AM",
      residencyCountryCode: "AM",
    });
    vi.mocked(eligibilityRepository.findJurisdictionByCode).mockResolvedValue(
      allowedJurisdiction(),
    );
    vi.mocked(eligibilityRepository.listPublishedLegalDocuments).mockResolvedValue(
      [],
    );
    vi.mocked(drawRepository.findDrawByDateUtc).mockResolvedValue(activeDraw());
    vi.mocked(attemptsRepository.findFreeTokenForUserDraw).mockResolvedValue(null);
    vi.mocked(attemptsRepository.createFreeToken).mockImplementation(
      async (uid, drawId, issuedAt) => ({
        ...issuedToken(uid, drawId),
        id: "new-free-token",
        issuedAt,
      }),
    );
    vi.mocked(sessionsRepository.findSponsorTokenForUserDraw).mockResolvedValue(
      null,
    );
    vi.mocked(sessionsRepository.findCompletedSessionForUserDraw).mockResolvedValue(
      null,
    );
    vi.mocked(sessionsRepository.findStartedSessionForUserDraw).mockResolvedValue(
      null,
    );
    vi.mocked(campaignsRepository.findLiveCampaign).mockResolvedValue({
      ...allowedJurisdiction(),
      id: "campaign-id",
      title: "Campaign",
      sponsorName: "Sponsor",
      mediaType: "video",
      mediaStorageKey: null,
      mediaUrl: "https://example.com/ad.mp4",
      targetUrl: "https://example.com",
      startAt: new Date(Date.now() - 60_000),
      endAt: new Date(Date.now() + 86_400_000),
      durationSeconds: 10,
      skippable: false,
      skippableAfterSeconds: null,
      completionRule: "full_duration",
      status: "live",
      priority: 1,
      prepaymentAmount: null,
      prepaymentCurrency: null,
      prepaymentReceivedAt: new Date(),
      prepaymentReference: "ref",
      utmCampaign: null,
      createdByAdminId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(sessionsRepository.createAdViewSession).mockResolvedValue({
      id: "session-id",
      userId,
      campaignId: "campaign-id",
      drawId: "draw-id",
      status: "started",
      startedAt: new Date(),
      completedAt: null,
      watchDurationMs: null,
      skipUsed: false,
      clientIpHash: null,
      deviceFingerprintHash: null,
      invalidReason: null,
      attemptTokenId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });

  it("allowed jurisdiction can claim free token", async () => {
    const result = await claimFreeAttemptToken(userId);
    expect(result.token.source).toBe("free");
    expect(attemptsRepository.createFreeToken).toHaveBeenCalled();
  });

  it("allowed jurisdiction can start sponsor session when campaign is live", async () => {
    const result = await startSponsorSession(userId, {});
    expect(result.session.sessionId).toBe("session-id");
    expect(sessionsRepository.createAdViewSession).toHaveBeenCalled();
  });
});
