import type {
  AdViewSession,
  ApiErrorEnvelope,
  ApiRequestOptions,
  ApiSuccessEnvelope,
  AttemptToken,
  DevAuthCredentials,
  EligibilityResult,
  GuessRecord,
  LegalDocument,
  PayoutRecord,
  PublicDraw,
  PublicResult,
  SponsorCampaignSession,
  UserGuessResult,
  UserProfileSummary,
} from "./types";
import { ApiClientError } from "./types";
import { buildDevAuthHeaders } from "@/lib/auth/dev-auth";

function getApiBase(): string {
  if (typeof window !== "undefined") {
    return "/api/v1";
  }
  const port = process.env.PORT ?? "3000";
  const host = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : `http://localhost:${port}`;
  return `${host}/api/v1`;
}

function buildHeaders(options: ApiRequestOptions): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...options.headers,
  };

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (options.idempotencyKey) {
    headers["Idempotency-Key"] = options.idempotencyKey;
  }

  Object.assign(headers, buildDevAuthHeaders(options.auth));

  return headers;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const response = await fetch(`${getApiBase()}${path}`, {
    method: options.method ?? "GET",
    headers: buildHeaders(options),
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
  });

  const payload: unknown = await response.json();

  if (!response.ok) {
    const envelope = payload as ApiErrorEnvelope;
    throw new ApiClientError(
      envelope.error,
      response.status,
      envelope.meta.requestId,
    );
  }

  return (payload as ApiSuccessEnvelope<T>).data;
}

export function parseApiEnvelope<T>(payload: unknown): ApiSuccessEnvelope<T> {
  return payload as ApiSuccessEnvelope<T>;
}

export function parseApiError(payload: unknown): ApiErrorEnvelope {
  return payload as ApiErrorEnvelope;
}

export const api = {
  getCurrentDraw(): Promise<{ draw: PublicDraw | null }> {
    return apiRequest("/draws/current");
  },

  getEligibility(auth: DevAuthCredentials): Promise<{ eligibility: EligibilityResult }> {
    return apiRequest("/eligibility", { auth });
  },

  updateProfile(
    auth: DevAuthCredentials,
    body: {
      countryCode?: string;
      regionCode?: string | null;
      dateOfBirth?: string;
      residencyCountryCode?: string;
    },
  ): Promise<{ profile: UserProfileSummary }> {
    return apiRequest("/account/profile", { method: "PATCH", body, auth });
  },

  getLegalDocuments(
    auth: DevAuthCredentials,
  ): Promise<{ documents: LegalDocument[] }> {
    return apiRequest("/legal/documents", { auth });
  },

  acceptLegalDocuments(
    auth: DevAuthCredentials,
    documentIds: string[],
  ): Promise<{ accepted: string[] }> {
    return apiRequest("/legal/acceptances", {
      method: "POST",
      body: { documentIds },
      auth,
    });
  },

  claimFreeAttempt(auth: DevAuthCredentials): Promise<{ token: AttemptToken }> {
    return apiRequest("/attempts/free/claim", { method: "POST", auth });
  },

  getMyAttempts(
    auth: DevAuthCredentials,
    draw?: string,
  ): Promise<{ tokens: AttemptToken[] }> {
    const query = draw ? `?draw=${draw}` : "";
    return apiRequest(`/attempts/me${query}`, { auth });
  },

  submitGuess(
    auth: DevAuthCredentials,
    input: { attemptTokenId: string; guessNumber: number },
    idempotencyKey: string,
  ): Promise<{ guess: GuessRecord }> {
    return apiRequest("/guesses", {
      method: "POST",
      body: input,
      auth,
      idempotencyKey,
    });
  },

  getMyGuesses(
    auth: DevAuthCredentials,
    draw?: string,
  ): Promise<{ guesses: GuessRecord[] }> {
    const query = draw ? `?draw=${draw}` : "";
    return apiRequest(`/guesses/me${query}`, { auth });
  },

  startSponsorSession(
    auth: DevAuthCredentials,
  ): Promise<{ session: SponsorCampaignSession }> {
    return apiRequest("/sponsor/sessions", { method: "POST", auth });
  },

  completeSponsorSession(
    auth: DevAuthCredentials,
    sessionId: string,
    skipUsed = false,
  ): Promise<{ token: AttemptToken }> {
    return apiRequest(`/sponsor/sessions/${sessionId}/complete`, {
      method: "POST",
      body: { skipUsed },
      auth,
    });
  },

  getMySponsorSession(
    auth: DevAuthCredentials,
    draw?: string,
  ): Promise<{ session: AdViewSession | null }> {
    const query = draw ? `?draw=${draw}` : "";
    return apiRequest(`/sponsor/sessions/me${query}`, { auth });
  },

  getResult(dateUtc: string): Promise<PublicResult> {
    return apiRequest(`/results/${dateUtc}`);
  },

  getMyResult(
    auth: DevAuthCredentials,
    dateUtc: string,
  ): Promise<{ guesses: UserGuessResult[] }> {
    return apiRequest(`/results/${dateUtc}/me`, { auth });
  },

  getPayouts(auth: DevAuthCredentials): Promise<{ payouts: PayoutRecord[] }> {
    return apiRequest("/account/payouts", { auth });
  },

  respondToPayout(
    auth: DevAuthCredentials,
    payoutId: string,
  ): Promise<{ payout: PayoutRecord }> {
    return apiRequest(`/account/payouts/${payoutId}/respond`, {
      method: "POST",
      auth,
    });
  },

  submitPayoutKyc(
    auth: DevAuthCredentials,
    payoutId: string,
  ): Promise<{ payout: PayoutRecord }> {
    return apiRequest(`/account/payouts/${payoutId}/kyc-submitted`, {
      method: "POST",
      auth,
    });
  },
};

export { ApiClientError };
