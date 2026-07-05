import type { Jurisdiction, LegalDocument, UserProfile } from "@prisma/client";
import type { EligibilityCheckInput } from "@accede/shared";
import { REQUIRED_LEGAL_DOCUMENT_SLUGS } from "@accede/shared";
import { isAgeEligible, parseDateOfBirth } from "./age";
import { eligibilityBlockedError } from "./eligibility.errors";
import { sponsorAdNotAllowedError } from "../sponsor/sponsor.errors";
import * as eligibilityRepository from "./eligibility.repository";
import { serializeJurisdictionSummary } from "./eligibility.serializer";
import type {
  EligibilityResult,
  MissingLegalDocumentSummary,
  ProfileEligibilityInput,
} from "./eligibility.types";

function blocked(
  status: EligibilityResult["status"],
  code: EligibilityResult["code"],
  message: string,
  partial: Partial<EligibilityResult> = {},
): EligibilityResult {
  return {
    allowed: false,
    status,
    code,
    message,
    jurisdiction: partial.jurisdiction ?? null,
    minAge: partial.minAge ?? null,
    missingLegalDocuments: partial.missingLegalDocuments ?? [],
    sponsorAdAllowed: partial.sponsorAdAllowed ?? false,
    payoutSupported: partial.payoutSupported ?? false,
  };
}

function allowedResult(jurisdiction: Jurisdiction): EligibilityResult {
  return {
    allowed: true,
    status: "allowed",
    code: "ALLOWED",
    message: "Participation is allowed",
    jurisdiction: serializeJurisdictionSummary(jurisdiction),
    minAge: jurisdiction.minAge,
    missingLegalDocuments: [],
    sponsorAdAllowed: jurisdiction.sponsorAdAllowed,
    payoutSupported: jurisdiction.payoutSupported,
  };
}

export async function resolveUserJurisdiction(
  profile: ProfileEligibilityInput,
): Promise<Jurisdiction | null> {
  if (profile.jurisdictionId) {
    const linked = await eligibilityRepository.findJurisdictionById(
      profile.jurisdictionId,
    );
    if (linked) {
      return linked;
    }
  }

  if (!profile.countryCode) {
    return null;
  }

  if (profile.regionCode) {
    const regional = await eligibilityRepository.findJurisdictionByCode(
      `${profile.countryCode}-${profile.regionCode}`,
    );
    if (regional) {
      return regional;
    }
  }

  const byCountry = await eligibilityRepository.findJurisdictionByCode(
    profile.countryCode,
  );
  if (byCountry) {
    return byCountry;
  }

  return eligibilityRepository.findJurisdictionForProfile({
    countryCode: profile.countryCode,
    regionCode: profile.regionCode,
  });
}

async function getMissingLegalDocuments(
  userId: string,
  jurisdiction: Jurisdiction,
): Promise<MissingLegalDocumentSummary[]> {
  if (!jurisdiction.legalDocsRequired) {
    return [];
  }

  const locale = jurisdiction.requiredLocale ?? "en";
  const docs = await eligibilityRepository.listPublishedLegalDocuments({
    jurisdictionId: jurisdiction.id,
    locale,
  });
  const docsBySlug = new Map(docs.map((doc) => [doc.slug, doc]));
  const missing: MissingLegalDocumentSummary[] = [];

  for (const slug of REQUIRED_LEGAL_DOCUMENT_SLUGS) {
    const doc = docsBySlug.get(slug);
    if (!doc) {
      if (jurisdiction.legalDocsAvailable) {
        missing.push({
          id: "",
          slug,
          version: "",
          title: slug,
        });
      }
      continue;
    }

    const accepted = await eligibilityRepository.getLatestAcceptanceForDocument(
      userId,
      doc.id,
    );
    const versionMatches =
      accepted?.documentVersionSnapshot === doc.version &&
      accepted.documentSlugSnapshot === doc.slug;

    if (!accepted || !versionMatches) {
      missing.push({
        id: doc.id,
        slug: doc.slug,
        version: doc.version,
        title: doc.title,
      });
    }
  }

  return missing;
}

function evaluateJurisdictionRules(
  jurisdiction: Jurisdiction,
  profile: ProfileEligibilityInput,
  now: Date,
): EligibilityResult | null {
  const summary = serializeJurisdictionSummary(jurisdiction);
  const base = {
    jurisdiction: summary,
    minAge: jurisdiction.minAge,
    sponsorAdAllowed: jurisdiction.sponsorAdAllowed,
    payoutSupported: jurisdiction.payoutSupported,
  };

  if (jurisdiction.status === "under_review") {
    return blocked(
      "under_review",
      "ELIGIBILITY_UNDER_REVIEW",
      jurisdiction.blockedReasonPublic ??
        "Participation is under legal review in your region",
      base,
    );
  }

  if (jurisdiction.status === "blocked" || !jurisdiction.participationAllowed) {
    return blocked(
      "blocked",
      "ELIGIBILITY_BLOCKED",
      jurisdiction.blockedReasonPublic ??
        "Participation is not available in your region",
      base,
    );
  }

  if (!jurisdiction.cashPrizeAllowed) {
    return blocked(
      "blocked",
      "ELIGIBILITY_CASH_PRIZE_BLOCKED",
      "Cash prizes are not permitted in your region",
      base,
    );
  }

  if (!jurisdiction.chancePromotionAllowed) {
    return blocked(
      "blocked",
      "ELIGIBILITY_CHANCE_PROMOTION_BLOCKED",
      "Chance-based promotions are not permitted in your region",
      base,
    );
  }

  if (jurisdiction.licenseRequired && !jurisdiction.licenseObtained) {
    return blocked(
      "blocked",
      "ELIGIBILITY_LICENSE_REQUIRED",
      "Required license has not been obtained for your region",
      base,
    );
  }

  if (jurisdiction.localRepRequired && !jurisdiction.localRepAvailable) {
    return blocked(
      "blocked",
      "ELIGIBILITY_LOCAL_REP_REQUIRED",
      "Local representative requirements are not met for your region",
      base,
    );
  }

  if (!jurisdiction.taxSupported) {
    return blocked(
      "blocked",
      "ELIGIBILITY_TAX_UNSUPPORTED",
      "Tax handling is not supported in your region",
      base,
    );
  }

  if (!jurisdiction.payoutSupported) {
    return blocked(
      "blocked",
      "ELIGIBILITY_PAYOUT_UNSUPPORTED",
      "Payouts are not supported in your region",
      base,
    );
  }

  if (!jurisdiction.sponsorAdAllowed) {
    return blocked(
      "blocked",
      "ELIGIBILITY_SPONSOR_AD_UNSUPPORTED",
      "Prize participation is not available in your region",
      base,
    );
  }

  if (jurisdiction.legalDocsRequired && !jurisdiction.legalDocsAvailable) {
    return blocked(
      "blocked",
      "LEGAL_DOCUMENT_NOT_FOUND",
      "Required legal documents are not available for your region",
      base,
    );
  }

  if (jurisdiction.residentsOnly) {
    if (
      !profile.residencyCountryCode ||
      profile.residencyCountryCode !== jurisdiction.countryCode
    ) {
      return blocked(
        "needs_profile",
        "PROFILE_INCOMPLETE",
        "Residency declaration is required for your region",
        base,
      );
    }
  }

  if (!profile.countryCode) {
    return blocked(
      "needs_profile",
      "ELIGIBILITY_COUNTRY_REQUIRED",
      "Country is required to determine eligibility",
      base,
    );
  }

  if (!profile.dateOfBirth) {
    return blocked(
      "needs_profile",
      "ELIGIBILITY_DOB_REQUIRED",
      "Date of birth is required to determine eligibility",
      base,
    );
  }

  if (jurisdiction.minAge < 18) {
    return blocked(
      "blocked",
      "ELIGIBILITY_JURISDICTION_NOT_SUPPORTED",
      "Age rules for your region are not configured",
      base,
    );
  }

  if (!isAgeEligible(profile.dateOfBirth, jurisdiction.minAge, now)) {
    return blocked(
      "age_blocked",
      "ELIGIBILITY_AGE_BLOCKED",
      `You must be at least ${jurisdiction.minAge} years old to participate`,
      base,
    );
  }

  return null;
}

export async function getRequiredLegalDocuments(
  userId: string,
  jurisdiction: Jurisdiction,
): Promise<LegalDocument[]> {
  const locale = jurisdiction.requiredLocale ?? "en";
  const docs = await eligibilityRepository.listPublishedLegalDocuments({
    jurisdictionId: jurisdiction.id,
    locale,
  });
  return docs.filter((doc) =>
    (REQUIRED_LEGAL_DOCUMENT_SLUGS as readonly string[]).includes(doc.slug),
  );
}

export async function hasAcceptedRequiredLegalDocuments(
  userId: string,
  jurisdiction: Jurisdiction,
): Promise<boolean> {
  const missing = await getMissingLegalDocuments(userId, jurisdiction);
  return missing.length === 0;
}

export async function evaluateEligibility(
  userId: string | null,
  profile: ProfileEligibilityInput,
  now = new Date(),
): Promise<EligibilityResult> {
  if (!profile.countryCode) {
    return blocked(
      "needs_profile",
      "PROFILE_INCOMPLETE",
      "Complete your profile with country and date of birth",
    );
  }

  const jurisdiction = await resolveUserJurisdiction(profile);
  if (!jurisdiction) {
    return blocked(
      "blocked",
      "ELIGIBILITY_JURISDICTION_NOT_SUPPORTED",
      "Participation is not supported in your region",
    );
  }

  const ruleBlock = evaluateJurisdictionRules(jurisdiction, profile, now);
  if (ruleBlock) {
    return ruleBlock;
  }

  if (userId) {
    const missing = await getMissingLegalDocuments(userId, jurisdiction);
    if (missing.length > 0) {
      return blocked(
        "needs_legal_acceptance",
        "LEGAL_ACCEPTANCE_REQUIRED",
        "Accept all required legal documents before participating",
        {
          jurisdiction: serializeJurisdictionSummary(jurisdiction),
          minAge: jurisdiction.minAge,
          missingLegalDocuments: missing,
          sponsorAdAllowed: jurisdiction.sponsorAdAllowed,
          payoutSupported: jurisdiction.payoutSupported,
        },
      );
    }
  }

  return allowedResult(jurisdiction);
}

export async function getUserEligibility(
  userId: string,
  now = new Date(),
): Promise<EligibilityResult> {
  const profile = await eligibilityRepository.findUserProfile(userId);
  if (!profile) {
    return blocked(
      "needs_profile",
      "PROFILE_INCOMPLETE",
      "Complete your profile with country and date of birth",
    );
  }

  return evaluateEligibility(
    userId,
    {
      countryCode: profile.countryCode,
      regionCode: profile.regionCode,
      dateOfBirth: profile.dateOfBirth,
      residencyCountryCode: profile.residencyCountryCode,
      jurisdictionId: profile.jurisdictionId,
    },
    now,
  );
}

export async function previewEligibility(
  input: EligibilityCheckInput,
  now = new Date(),
): Promise<EligibilityResult> {
  return evaluateEligibility(
    null,
    {
      countryCode: input.countryCode,
      regionCode: input.regionCode ?? null,
      dateOfBirth: parseDateOfBirth(input.dateOfBirth),
      residencyCountryCode: input.residencyCountryCode ?? input.countryCode,
      jurisdictionId: null,
    },
    now,
  );
}

export async function assertCanParticipate(userId: string, now = new Date()) {
  const result = await getUserEligibility(userId, now);
  if (!result.allowed) {
    throw eligibilityBlockedError(result);
  }
  return result;
}

export async function assertCanClaimAttempt(
  userId: string,
  _drawId: string,
  now = new Date(),
) {
  return assertCanParticipate(userId, now);
}

export async function assertCanSubmitGuess(
  userId: string,
  _drawId: string,
  now = new Date(),
) {
  return assertCanParticipate(userId, now);
}

export async function assertSponsorAdAllowed(userId: string, _now = new Date()) {
  const profile = await eligibilityRepository.findUserProfile(userId);
  if (!profile) {
    throw eligibilityBlockedError(
      blocked(
        "needs_profile",
        "PROFILE_INCOMPLETE",
        "Complete your profile with country and date of birth",
      ),
    );
  }

  const jurisdiction = await resolveUserJurisdiction(
    profileFromUserProfile(profile),
  );
  if (!jurisdiction || !jurisdiction.sponsorAdAllowed) {
    throw sponsorAdNotAllowedError();
  }

  return jurisdiction;
}

export function profileFromUserProfile(profile: UserProfile): ProfileEligibilityInput {
  return {
    countryCode: profile.countryCode,
    regionCode: profile.regionCode,
    dateOfBirth: profile.dateOfBirth,
    residencyCountryCode: profile.residencyCountryCode,
    jurisdictionId: profile.jurisdictionId,
  };
}
