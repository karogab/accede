import type {
  EligibilityErrorCode,
  EligibilityStatus,
} from "@accede/shared";

export interface EligibilityJurisdictionSummary {
  code: string;
  name: string;
  countryCode: string;
  regionCode: string | null;
  status: string;
  minAge: number;
  sponsorAdAllowed: boolean;
  payoutSupported: boolean;
}

export interface MissingLegalDocumentSummary {
  id: string;
  slug: string;
  version: string;
  title: string;
}

export interface EligibilityResult {
  allowed: boolean;
  status: EligibilityStatus;
  code: EligibilityErrorCode | "ALLOWED";
  message: string;
  jurisdiction: EligibilityJurisdictionSummary | null;
  minAge: number | null;
  missingLegalDocuments: MissingLegalDocumentSummary[];
  sponsorAdAllowed: boolean;
  payoutSupported: boolean;
}

export interface ProfileEligibilityInput {
  countryCode: string | null;
  regionCode: string | null;
  dateOfBirth: Date | null;
  residencyCountryCode: string | null;
  jurisdictionId: string | null;
}
