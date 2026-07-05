import type { ApiErrorBody } from "@/lib/api/types";

export function getErrorMessage(error: ApiErrorBody): string {
  return error.message;
}

export function isAuthError(code: string): boolean {
  return code === "AUTH_REQUIRED" || code === "UNAUTHORIZED";
}

export function isEligibilityBlocked(code: string): boolean {
  return (
    code.startsWith("ELIGIBILITY_") ||
    code === "LEGAL_ACCEPTANCE_REQUIRED" ||
    code === "PROFILE_INCOMPLETE"
  );
}

export function getBlockedTitle(code: string): string {
  const titles: Record<string, string> = {
    ELIGIBILITY_JURISDICTION_NOT_SUPPORTED: "Region not supported",
    ELIGIBILITY_AGE_BLOCKED: "Age requirement not met",
    ELIGIBILITY_UNDER_REVIEW: "Under review",
    ELIGIBILITY_BLOCKED: "Participation unavailable",
    LEGAL_ACCEPTANCE_REQUIRED: "Legal documents required",
    ELIGIBILITY_COUNTRY_REQUIRED: "Country required",
    ELIGIBILITY_DOB_REQUIRED: "Date of birth required",
    ELIGIBILITY_SPONSOR_AD_UNSUPPORTED: "Sponsor attempt unavailable",
    ELIGIBILITY_PAYOUT_UNSUPPORTED: "Payout unavailable in your region",
    SPONSOR_NO_LIVE_CAMPAIGN: "No sponsor campaign available",
    SPONSOR_TOKEN_ALREADY_EXISTS: "Sponsor attempt already used",
  };
  return titles[code] ?? "Action unavailable";
}
