import type { Prisma, Jurisdiction, LegalDocument } from "@prisma/client";
import type { EligibilityResult } from "./eligibility.types";

export function serializeJurisdictionSummary(
  jurisdiction: Jurisdiction,
): EligibilityResult["jurisdiction"] {
  return {
    code: jurisdiction.code,
    name: jurisdiction.name,
    countryCode: jurisdiction.countryCode,
    regionCode: jurisdiction.regionCode,
    status: jurisdiction.status,
    minAge: jurisdiction.minAge,
    sponsorAdAllowed: jurisdiction.sponsorAdAllowed,
    payoutSupported: jurisdiction.payoutSupported,
  };
}

export function serializeEligibilityResult(
  result: EligibilityResult,
): EligibilityResult {
  return {
    allowed: result.allowed,
    status: result.status,
    code: result.code,
    message: result.message,
    jurisdiction: result.jurisdiction,
    minAge: result.minAge,
    missingLegalDocuments: result.missingLegalDocuments,
    sponsorAdAllowed: result.sponsorAdAllowed,
    payoutSupported: result.payoutSupported,
  };
}

export interface LegalDocumentUserResponse {
  id: string;
  slug: string;
  locale: string;
  version: string;
  title: string;
  contentMarkdown: string;
  publishedAt: string | null;
  requiresReaccept: boolean;
}

export function serializeLegalDocumentUser(
  doc: LegalDocument,
): LegalDocumentUserResponse {
  return {
    id: doc.id,
    slug: doc.slug,
    locale: doc.locale,
    version: doc.version,
    title: doc.title,
    contentMarkdown: doc.contentMarkdown,
    publishedAt: doc.publishedAt ? doc.publishedAt.toISOString() : null,
    requiresReaccept: doc.requiresReaccept,
  };
}

export interface JurisdictionAdminResponse {
  id: string;
  code: string;
  countryCode: string;
  regionCode: string | null;
  name: string;
  status: string;
  participationAllowed: boolean;
  sponsorAdAllowed: boolean;
  minAge: number;
  cashPrizeAllowed: boolean;
  chancePromotionAllowed: boolean;
  licenseRequired: boolean;
  licenseObtained: boolean;
  localRepRequired: boolean;
  localRepAvailable: boolean;
  taxSupported: boolean;
  payoutSupported: boolean;
  residentsOnly: boolean;
  requiredLocale: string | null;
  legalDocsRequired: boolean;
  legalDocsAvailable: boolean;
  blockedReasonPublic: string | null;
  notes: string | null;
  effectiveFrom: string | null;
  createdAt: string;
  updatedAt: string;
}

export function serializeJurisdictionAdmin(
  jurisdiction: Jurisdiction,
): JurisdictionAdminResponse {
  return {
    id: jurisdiction.id,
    code: jurisdiction.code,
    countryCode: jurisdiction.countryCode,
    regionCode: jurisdiction.regionCode,
    name: jurisdiction.name,
    status: jurisdiction.status,
    participationAllowed: jurisdiction.participationAllowed,
    sponsorAdAllowed: jurisdiction.sponsorAdAllowed,
    minAge: jurisdiction.minAge,
    cashPrizeAllowed: jurisdiction.cashPrizeAllowed,
    chancePromotionAllowed: jurisdiction.chancePromotionAllowed,
    licenseRequired: jurisdiction.licenseRequired,
    licenseObtained: jurisdiction.licenseObtained,
    localRepRequired: jurisdiction.localRepRequired,
    localRepAvailable: jurisdiction.localRepAvailable,
    taxSupported: jurisdiction.taxSupported,
    payoutSupported: jurisdiction.payoutSupported,
    residentsOnly: jurisdiction.residentsOnly,
    requiredLocale: jurisdiction.requiredLocale,
    legalDocsRequired: jurisdiction.legalDocsRequired,
    legalDocsAvailable: jurisdiction.legalDocsAvailable,
    blockedReasonPublic: jurisdiction.blockedReasonPublic,
    notes: jurisdiction.notes,
    effectiveFrom: jurisdiction.effectiveFrom
      ? jurisdiction.effectiveFrom.toISOString()
      : null,
    createdAt: jurisdiction.createdAt.toISOString(),
    updatedAt: jurisdiction.updatedAt.toISOString(),
  };
}

export function serializeAuditJurisdictionState(
  jurisdiction: Jurisdiction,
): Prisma.InputJsonObject {
  return {
    id: jurisdiction.id,
    code: jurisdiction.code,
    status: jurisdiction.status,
    participationAllowed: jurisdiction.participationAllowed,
    sponsorAdAllowed: jurisdiction.sponsorAdAllowed,
    minAge: jurisdiction.minAge,
    payoutSupported: jurisdiction.payoutSupported,
  };
}

export function serializeAuditLegalDocumentState(
  doc: LegalDocument,
): Prisma.InputJsonObject {
  return {
    id: doc.id,
    slug: doc.slug,
    version: doc.version,
    status: doc.status,
    jurisdictionId: doc.jurisdictionId,
    locale: doc.locale,
  };
}
