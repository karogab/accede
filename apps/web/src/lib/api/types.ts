import type { ApiMeta } from "@accede/shared";

export type { ApiMeta };

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ApiSuccessEnvelope<T> {
  data: T;
  meta: ApiMeta;
}

export interface ApiErrorEnvelope {
  error: ApiErrorBody;
  meta: ApiMeta;
}

export interface PublicDraw {
  id: string;
  dateUtc: string;
  minNumber: number;
  maxNumber: number;
  status: string;
  commitHash: string | null;
  commitPublishedAt: string | null;
  revealPublishedAt: string | null;
  grossPrizeAmount: string | null;
  grossPrizeCurrency: string | null;
  serverTime: string;
  secretNumber?: number;
  salt?: string;
  verificationPayload?: string;
}

export interface EligibilityJurisdiction {
  code: string;
  name: string;
  countryCode: string;
  regionCode: string | null;
  status: string;
  minAge: number;
  sponsorAdAllowed: boolean;
  payoutSupported: boolean;
}

export interface MissingLegalDocument {
  id: string;
  slug: string;
  version: string;
  title: string;
}

export interface EligibilityResult {
  allowed: boolean;
  status: string;
  code: string;
  message: string;
  jurisdiction: EligibilityJurisdiction | null;
  minAge: number | null;
  missingLegalDocuments: MissingLegalDocument[];
  sponsorAdAllowed: boolean;
  payoutSupported: boolean;
}

export interface UserProfileSummary {
  countryCode: string | null;
  regionCode: string | null;
  residencyCountryCode: string | null;
  jurisdictionId: string | null;
  hasDateOfBirth: boolean;
}

export interface LegalDocument {
  id: string;
  slug: string;
  locale: string;
  version: string;
  title: string;
  contentMarkdown: string;
  publishedAt: string | null;
  requiresReaccept: boolean;
}

export interface AttemptToken {
  id: string;
  drawId: string;
  source: string;
  status: string;
  issuedAt: string;
  consumedAt: string | null;
  guess?: {
    id: string;
    guessNumber: number;
    submittedAt: string;
    status: string;
  };
}

export interface GuessSummary {
  id: string;
  guessNumber: number;
  submittedAt: string;
  status: string;
}

export interface GuessRecord {
  id: string;
  drawId: string;
  attemptTokenId: string;
  guessNumber: number;
  submittedAt: string;
  status: string;
  tokenSource?: string;
  draw?: {
    dateUtc: string;
    minNumber: number;
    maxNumber: number;
    status: string;
  };
}

export interface UserGuessResult {
  id: string;
  guessNumber: number;
  submittedAt: string;
  absoluteDelta: number | null;
  rank: number | null;
  tokenSource: string;
  status: string;
}

export interface SponsorCampaignSession {
  sessionId: string;
  campaignId: string;
  title: string;
  sponsorName: string;
  mediaType: string;
  mediaUrl: string | null;
  targetUrl: string;
  durationSeconds: number;
  skippable: boolean;
  skippableAfterSeconds: number | null;
  completionRule: string;
  startedAt: string;
}

export interface AdViewSession {
  id: string;
  campaignId: string;
  drawId: string;
  status: string;
  startedAt: string;
  completedAt: string | null;
  skipUsed: boolean;
  token?: AttemptToken;
}

export interface ResultVerification {
  payload: string;
  commitHash: string;
  recomputedHash: string;
  valid: boolean;
  version: string;
}

export interface WinnerSummary {
  hasWinner: boolean;
  winningGuessNumber: number | null;
  absoluteDelta: number | null;
  submittedAt: string | null;
  coWinnerCount: number;
  maskedWinnerLabels: string[];
}

export interface PublicResult {
  draw: {
    id: string;
    dateUtc: string;
    minNumber: number;
    maxNumber: number;
    status: string;
    commitHash: string | null;
    secretNumber: number;
    salt: string;
    revealPublishedAt: string | null;
    winnerComputedAt: string | null;
    grossPrizeAmount: string | null;
    grossPrizeCurrency: string | null;
  };
  verification: ResultVerification;
  winnerSummary: WinnerSummary;
  currentUserResult: UserGuessResult[] | null;
}

export interface PayoutRecord {
  id: string;
  drawId: string;
  status: string;
  grossAmount: string | null;
  netAmount: string | null;
  currency: string | null;
  winnerResponseDeadlineAt: string | null;
  kycDeadlineAt: string | null;
  respondedAt: string | null;
  kycSubmittedAt: string | null;
  paidAt: string | null;
  isPayable: boolean;
  statusMessage: string;
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PATCH";
  body?: unknown;
  headers?: Record<string, string>;
  auth?: DevAuthCredentials | null;
  idempotencyKey?: string;
}

export interface DevAuthCredentials {
  subject: string;
  email: string;
}

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: Record<string, unknown>;
  readonly requestId: string;

  constructor(
    error: ApiErrorBody,
    status: number,
    requestId: string,
  ) {
    super(error.message);
    this.name = "ApiClientError";
    this.code = error.code;
    this.status = status;
    this.details = error.details;
    this.requestId = requestId;
  }
}
