import type { DevAuthCredentials } from "@/lib/api/types";

const STORAGE_KEY = "accede-dev-auth";

export function buildDevAuthEmail(subject: string): string {
  const trimmed = subject.trim();
  return `${trimmed || "dev-user"}@dev.accede.local`;
}

export function normalizeDevAuthCredentials(
  credentials: DevAuthCredentials,
): DevAuthCredentials {
  if (
    credentials.email === "user@example.com" ||
    credentials.email.endsWith("@example.com")
  ) {
    return {
      ...credentials,
      email: buildDevAuthEmail(credentials.subject),
    };
  }
  return credentials;
}

export function isDevAuthAvailable(): boolean {
  return process.env.NODE_ENV === "development";
}

export function readDevAuthFromStorage(): DevAuthCredentials | null {
  if (!isDevAuthAvailable() || typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as DevAuthCredentials;
    if (!parsed.subject || !parsed.email) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeDevAuthToStorage(credentials: DevAuthCredentials): void {
  if (!isDevAuthAvailable() || typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(credentials));
}

export function clearDevAuthStorage(): void {
  if (!isDevAuthAvailable() || typeof window === "undefined") {
    return;
  }
  window.localStorage.removeItem(STORAGE_KEY);
}

export function buildDevAuthHeaders(
  auth: DevAuthCredentials | null | undefined,
): Record<string, string> {
  if (!isDevAuthAvailable() || !auth) {
    return {};
  }
  return {
    "x-dev-auth-subject": auth.subject,
    "x-dev-auth-email": auth.email,
  };
}
