import type { AttemptToken } from "@/lib/api/types";

export function isAttemptTokenSubmittable(token: AttemptToken): boolean {
  return token.status === "issued" && !token.guess;
}
