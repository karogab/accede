import { describe, expect, it, vi, beforeEach } from "vitest";
import type { Jurisdiction } from "@prisma/client";
import { evaluateEligibility } from "./eligibility.service";
import * as eligibilityRepository from "./eligibility.repository";

vi.mock("./eligibility.repository", () => ({
  findJurisdictionById: vi.fn(),
  findJurisdictionByCode: vi.fn(),
  findJurisdictionForProfile: vi.fn(),
  listPublishedLegalDocuments: vi.fn(),
  getLatestAcceptanceForDocument: vi.fn(),
}));

function baseJurisdiction(
  overrides: Partial<Jurisdiction> = {},
): Jurisdiction {
  return {
    id: "jurisdiction-id",
    code: "AM",
    countryCode: "AM",
    regionCode: null,
    name: "Armenia",
    status: "supported",
    participationAllowed: true,
    sponsorAdAllowed: true,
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
    legalDocsRequired: true,
    legalDocsAvailable: true,
    blockedReasonPublic: null,
    notes: "internal admin notes",
    effectiveFrom: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe("evaluateEligibility", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(eligibilityRepository.findJurisdictionByCode).mockResolvedValue(
      baseJurisdiction(),
    );
    vi.mocked(eligibilityRepository.listPublishedLegalDocuments).mockResolvedValue(
      [],
    );
  });

  it("blocks unsupported country", async () => {
    vi.mocked(eligibilityRepository.findJurisdictionByCode).mockResolvedValue(null);
    vi.mocked(eligibilityRepository.findJurisdictionForProfile).mockResolvedValue(
      null,
    );

    const result = await evaluateEligibility(
      null,
      {
        countryCode: "ZZ",
        regionCode: null,
        dateOfBirth: new Date("1990-01-01T00:00:00.000Z"),
        residencyCountryCode: "ZZ",
        jurisdictionId: null,
      },
    );

    expect(result.allowed).toBe(false);
    expect(result.code).toBe("ELIGIBILITY_JURISDICTION_NOT_SUPPORTED");
  });

  it("blocks when payout unsupported", async () => {
    vi.mocked(eligibilityRepository.findJurisdictionByCode).mockResolvedValue(
      baseJurisdiction({ payoutSupported: false }),
    );

    const result = await evaluateEligibility(
      null,
      {
        countryCode: "AM",
        regionCode: null,
        dateOfBirth: new Date("1990-01-01T00:00:00.000Z"),
        residencyCountryCode: "AM",
        jurisdictionId: null,
      },
    );

    expect(result.code).toBe("ELIGIBILITY_PAYOUT_UNSUPPORTED");
  });

  it("blocks sponsor-ad unsupported regions for MVP participation", async () => {
    vi.mocked(eligibilityRepository.findJurisdictionByCode).mockResolvedValue(
      baseJurisdiction({ sponsorAdAllowed: false }),
    );

    const result = await evaluateEligibility(
      null,
      {
        countryCode: "AM",
        regionCode: null,
        dateOfBirth: new Date("1990-01-01T00:00:00.000Z"),
        residencyCountryCode: "AM",
        jurisdictionId: null,
      },
    );

    expect(result.allowed).toBe(false);
    expect(result.code).toBe("ELIGIBILITY_SPONSOR_AD_UNSUPPORTED");
    expect(result.sponsorAdAllowed).toBe(false);
  });

  it("blocks missing DOB", async () => {
    const result = await evaluateEligibility(
      null,
      {
        countryCode: "AM",
        regionCode: null,
        dateOfBirth: null,
        residencyCountryCode: "AM",
        jurisdictionId: null,
      },
    );

    expect(result.code).toBe("ELIGIBILITY_DOB_REQUIRED");
  });

  it("does not expose admin notes in result", async () => {
    const result = await evaluateEligibility(
      "user-id",
      {
        countryCode: "AM",
        regionCode: null,
        dateOfBirth: new Date("1990-01-01T00:00:00.000Z"),
        residencyCountryCode: "AM",
        jurisdictionId: null,
      },
    );

    expect(JSON.stringify(result)).not.toContain("internal admin notes");
    expect(result.jurisdiction).not.toHaveProperty("notes");
  });
});
