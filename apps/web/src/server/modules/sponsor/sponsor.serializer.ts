import type {
  AdViewSession,
  AttemptToken,
  Prisma,
  SponsorCampaign,
} from "@prisma/client";

export interface SponsorCampaignUserResponse {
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

export interface SponsorCampaignAdminResponse {
  id: string;
  title: string;
  sponsorName: string;
  mediaType: string;
  mediaStorageKey: string | null;
  mediaUrl: string | null;
  targetUrl: string;
  startAt: string;
  endAt: string;
  durationSeconds: number;
  skippable: boolean;
  skippableAfterSeconds: number | null;
  completionRule: string;
  status: string;
  priority: number;
  prepaymentAmount: string | null;
  prepaymentCurrency: string | null;
  prepaymentReceivedAt: string | null;
  prepaymentReference: string | null;
  utmCampaign: string | null;
  createdByAdminId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdViewSessionUserResponse {
  id: string;
  campaignId: string;
  drawId: string;
  status: string;
  startedAt: string;
  completedAt: string | null;
  skipUsed: boolean;
  token?: SponsorTokenUserResponse;
}

export interface AdViewSessionAdminResponse {
  id: string;
  userId: string;
  campaignId: string;
  drawId: string;
  status: string;
  startedAt: string;
  completedAt: string | null;
  watchDurationMs: number | null;
  skipUsed: boolean;
  invalidReason: string | null;
  attemptTokenId: string | null;
  clientIpHash: string | null;
  deviceFingerprintHash: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SponsorTokenUserResponse {
  id: string;
  drawId: string;
  source: string;
  status: string;
  issuedAt: string;
  consumedAt: string | null;
}

export function serializeSponsorCampaignUser(
  session: AdViewSession,
  campaign: SponsorCampaign,
): SponsorCampaignUserResponse {
  return {
    sessionId: session.id,
    campaignId: campaign.id,
    title: campaign.title,
    sponsorName: campaign.sponsorName,
    mediaType: campaign.mediaType,
    mediaUrl: campaign.mediaUrl,
    targetUrl: campaign.targetUrl,
    durationSeconds: campaign.durationSeconds,
    skippable: campaign.skippable,
    skippableAfterSeconds: campaign.skippableAfterSeconds,
    completionRule: campaign.completionRule,
    startedAt: session.startedAt.toISOString(),
  };
}

export interface SponsorCampaignAdminSerializeOptions {
  /**
   * Whether to include billing/prepayment fields. Only finance/superadmin
   * should see billing. Defaults to true for backward compatibility; callers
   * on read/mutation paths pass the role-derived value explicitly.
   */
  includeBilling?: boolean;
}

export function serializeSponsorCampaignAdmin(
  campaign: SponsorCampaign,
  options: SponsorCampaignAdminSerializeOptions = {},
): SponsorCampaignAdminResponse {
  const includeBilling = options.includeBilling ?? true;
  return {
    id: campaign.id,
    title: campaign.title,
    sponsorName: campaign.sponsorName,
    mediaType: campaign.mediaType,
    mediaStorageKey: campaign.mediaStorageKey,
    mediaUrl: campaign.mediaUrl,
    targetUrl: campaign.targetUrl,
    startAt: campaign.startAt.toISOString(),
    endAt: campaign.endAt.toISOString(),
    durationSeconds: campaign.durationSeconds,
    skippable: campaign.skippable,
    skippableAfterSeconds: campaign.skippableAfterSeconds,
    completionRule: campaign.completionRule,
    status: campaign.status,
    priority: campaign.priority,
    prepaymentAmount: includeBilling
      ? (campaign.prepaymentAmount?.toString() ?? null)
      : null,
    prepaymentCurrency: includeBilling ? campaign.prepaymentCurrency : null,
    prepaymentReceivedAt:
      includeBilling && campaign.prepaymentReceivedAt
        ? campaign.prepaymentReceivedAt.toISOString()
        : null,
    prepaymentReference: includeBilling ? campaign.prepaymentReference : null,
    utmCampaign: campaign.utmCampaign,
    createdByAdminId: campaign.createdByAdminId,
    createdAt: campaign.createdAt.toISOString(),
    updatedAt: campaign.updatedAt.toISOString(),
  };
}

export function serializeAuditCampaignState(
  campaign: SponsorCampaign,
): Prisma.InputJsonObject {
  return {
    id: campaign.id,
    title: campaign.title,
    status: campaign.status,
    priority: campaign.priority,
    startAt: campaign.startAt.toISOString(),
    endAt: campaign.endAt.toISOString(),
    prepaymentReceivedAt: campaign.prepaymentReceivedAt?.toISOString() ?? null,
  };
}

export function serializeAdViewSessionUser(
  session: AdViewSession,
  token?: AttemptToken | null,
): AdViewSessionUserResponse {
  const response: AdViewSessionUserResponse = {
    id: session.id,
    campaignId: session.campaignId,
    drawId: session.drawId,
    status: session.status,
    startedAt: session.startedAt.toISOString(),
    completedAt: session.completedAt
      ? session.completedAt.toISOString()
      : null,
    skipUsed: session.skipUsed,
  };

  if (token) {
    response.token = serializeSponsorTokenUser(token);
  }

  return response;
}

export function serializeAdViewSessionAdmin(
  session: AdViewSession,
): AdViewSessionAdminResponse {
  return {
    id: session.id,
    userId: session.userId,
    campaignId: session.campaignId,
    drawId: session.drawId,
    status: session.status,
    startedAt: session.startedAt.toISOString(),
    completedAt: session.completedAt
      ? session.completedAt.toISOString()
      : null,
    watchDurationMs: session.watchDurationMs,
    skipUsed: session.skipUsed,
    invalidReason: session.invalidReason,
    attemptTokenId: session.attemptTokenId,
    clientIpHash: session.clientIpHash,
    deviceFingerprintHash: session.deviceFingerprintHash,
    createdAt: session.createdAt.toISOString(),
    updatedAt: session.updatedAt.toISOString(),
  };
}

export function serializeSponsorTokenUser(
  token: AttemptToken,
): SponsorTokenUserResponse {
  return {
    id: token.id,
    drawId: token.drawId,
    source: token.source,
    status: token.status,
    issuedAt: token.issuedAt.toISOString(),
    consumedAt: token.consumedAt ? token.consumedAt.toISOString() : null,
  };
}
