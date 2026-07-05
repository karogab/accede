export const WINNER_RESPONSE_WINDOW_DAYS = 7;
export const KYC_WINDOW_DAYS = 7;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const WINNER_RESPONSE_WINDOW_MS =
  WINNER_RESPONSE_WINDOW_DAYS * MS_PER_DAY;
export const KYC_WINDOW_MS = KYC_WINDOW_DAYS * MS_PER_DAY;

/**
 * Dev-only fallback minimum payout threshold. This is NOT a legally/financially
 * approved figure. Production must set PAYOUT_MINIMUM_THRESHOLD explicitly.
 */
export const DEV_DEFAULT_MINIMUM_THRESHOLD = "1.00";

export function addDays(from: Date, days: number): Date {
  return new Date(from.getTime() + days * MS_PER_DAY);
}
