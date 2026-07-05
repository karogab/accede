/** Stable locale for SSR/client hydration — never use bare toLocaleString(). */
const NUMBER_LOCALE = "en-US";

export function formatNumber(value: number): string {
  return value.toLocaleString(NUMBER_LOCALE);
}
