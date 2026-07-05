import type {
  AdminRole,
  CreateSponsorCampaignInput,
  RecordPrepaymentInput,
  UpdateCampaignStatusInput,
  UpdateSponsorCampaignInput,
} from "@accede/shared";
import type { SponsorCampaign } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import {
  SPONSOR_SESSION_EXPIRY_MS,
} from "@accede/shared";
import { createAuditLog } from "../../audit/audit-log.service";
import {
  sponsorCampaignNotFoundError,
  sponsorCampaignNotPrepaidError,
} from "./sponsor.errors";
import * as campaignsRepository from "./sponsor-campaigns.repository";
import * as sessionsRepository from "./sponsor-sessions.repository";
import {
  serializeAuditCampaignState,
  serializeSponsorCampaignAdmin,
} from "./sponsor.serializer";

export interface AdminMutationContext {
  requestId: string;
  actorId: string;
  ipHash?: string | null;
  /** Whether the acting admin may see billing/prepayment fields in the response. */
  includeBilling?: boolean;
}

/** Billing/prepayment fields are visible only to finance and superadmin. */
export function canViewSponsorBilling(role: AdminRole): boolean {
  return role === "finance" || role === "superadmin";
}

function validateCampaignReadyForLive(
  campaign: SponsorCampaign,
  now: Date,
): void {
  if (!campaign.prepaymentReceivedAt) {
    throw sponsorCampaignNotPrepaidError();
  }
  if (campaign.endAt < now) {
    throw sponsorCampaignNotPrepaidError();
  }
  if (!campaign.mediaUrl && !campaign.mediaStorageKey) {
    throw sponsorCampaignNotPrepaidError();
  }
  if (!campaign.targetUrl) {
    throw sponsorCampaignNotPrepaidError();
  }
  if (campaign.durationSeconds <= 0) {
    throw sponsorCampaignNotPrepaidError();
  }
  if (campaign.skippable) {
    if (
      !campaign.skippableAfterSeconds ||
      campaign.skippableAfterSeconds <= 0 ||
      campaign.skippableAfterSeconds > campaign.durationSeconds
    ) {
      throw sponsorCampaignNotPrepaidError();
    }
  } else if (campaign.skippableAfterSeconds !== null) {
    throw sponsorCampaignNotPrepaidError();
  }
}

function mapCreateInput(
  input: CreateSponsorCampaignInput,
  adminId: string,
) {
  return {
    title: input.title,
    sponsorName: input.sponsorName,
    mediaType: input.mediaType,
    mediaStorageKey: input.mediaStorageKey ?? null,
    mediaUrl: input.mediaUrl ?? null,
    targetUrl: input.targetUrl,
    startAt: new Date(input.startAt),
    endAt: new Date(input.endAt),
    durationSeconds: input.durationSeconds,
    skippable: input.skippable ?? false,
    skippableAfterSeconds: input.skippable
      ? (input.skippableAfterSeconds ?? null)
      : null,
    completionRule: input.completionRule,
    status: input.status ?? "pending_payment",
    priority: input.priority ?? 0,
    prepaymentAmount: input.prepaymentAmount
      ? new Decimal(input.prepaymentAmount)
      : null,
    prepaymentCurrency: input.prepaymentCurrency ?? null,
    utmCampaign: input.utmCampaign ?? null,
    createdByAdminId: adminId,
  };
}

export async function listCampaignsAdmin(
  page: number,
  pageSize: number,
  status?: SponsorCampaign["status"],
  includeBilling = true,
) {
  const skip = (page - 1) * pageSize;
  const { campaigns, total } = await campaignsRepository.listCampaignsAdmin({
    status,
    skip,
    take: pageSize,
  });

  return {
    campaigns: campaigns.map((campaign) =>
      serializeSponsorCampaignAdmin(campaign, { includeBilling }),
    ),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  };
}

export async function createCampaignAdmin(
  input: CreateSponsorCampaignInput,
  context: AdminMutationContext,
) {
  const status = input.status ?? "pending_payment";
  if (status === "live" || status === "scheduled") {
    throw sponsorCampaignNotPrepaidError();
  }

  const created = await campaignsRepository.createCampaign(
    mapCreateInput(input, context.actorId),
  );

  await createAuditLog({
    actorType: "admin",
    actorId: context.actorId,
    action: "sponsor_campaign.create",
    entityType: "sponsor_campaign",
    entityId: created.id,
    afterState: serializeAuditCampaignState(created),
    ipHash: context.ipHash ?? null,
    requestId: context.requestId,
  });

  return serializeSponsorCampaignAdmin(created, {
    includeBilling: context.includeBilling ?? true,
  });
}

export async function updateCampaignAdmin(
  id: string,
  input: UpdateSponsorCampaignInput,
  context: AdminMutationContext,
) {
  const before = await campaignsRepository.findCampaignById(id);
  if (!before) {
    throw sponsorCampaignNotFoundError();
  }

  if (before.status === "live") {
    const immutableKeys: (keyof UpdateSponsorCampaignInput)[] = [
      "completionRule",
      "durationSeconds",
      "skippable",
      "skippableAfterSeconds",
    ];
    for (const key of immutableKeys) {
      if (input[key] !== undefined) {
        throw sponsorCampaignNotPrepaidError();
      }
    }
  }

  const updated = await campaignsRepository.updateCampaign(id, {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.sponsorName !== undefined ? { sponsorName: input.sponsorName } : {}),
    ...(input.mediaType !== undefined ? { mediaType: input.mediaType } : {}),
    ...(input.mediaStorageKey !== undefined
      ? { mediaStorageKey: input.mediaStorageKey ?? null }
      : {}),
    ...(input.mediaUrl !== undefined ? { mediaUrl: input.mediaUrl ?? null } : {}),
    ...(input.targetUrl !== undefined ? { targetUrl: input.targetUrl } : {}),
    ...(input.startAt !== undefined ? { startAt: new Date(input.startAt) } : {}),
    ...(input.endAt !== undefined ? { endAt: new Date(input.endAt) } : {}),
    ...(input.durationSeconds !== undefined
      ? { durationSeconds: input.durationSeconds }
      : {}),
    ...(input.skippable !== undefined ? { skippable: input.skippable } : {}),
    ...(input.skippableAfterSeconds !== undefined
      ? { skippableAfterSeconds: input.skippableAfterSeconds ?? null }
      : {}),
    ...(input.completionRule !== undefined
      ? { completionRule: input.completionRule }
      : {}),
    ...(input.priority !== undefined ? { priority: input.priority } : {}),
    ...(input.utmCampaign !== undefined
      ? { utmCampaign: input.utmCampaign ?? null }
      : {}),
  });

  await createAuditLog({
    actorType: "admin",
    actorId: context.actorId,
    action: "sponsor_campaign.update",
    entityType: "sponsor_campaign",
    entityId: id,
    beforeState: serializeAuditCampaignState(before),
    afterState: serializeAuditCampaignState(updated),
    ipHash: context.ipHash ?? null,
    requestId: context.requestId,
  });

  return serializeSponsorCampaignAdmin(updated, {
    includeBilling: context.includeBilling ?? true,
  });
}

export async function recordPrepaymentAdmin(
  id: string,
  input: RecordPrepaymentInput,
  context: AdminMutationContext,
) {
  const before = await campaignsRepository.findCampaignById(id);
  if (!before) {
    throw sponsorCampaignNotFoundError();
  }

  const updated = await campaignsRepository.updateCampaign(id, {
    prepaymentAmount: new Decimal(input.prepaymentAmount),
    prepaymentCurrency: input.prepaymentCurrency,
    prepaymentReceivedAt: new Date(input.prepaymentReceivedAt),
    prepaymentReference: input.prepaymentReference,
  });

  await createAuditLog({
    actorType: "admin",
    actorId: context.actorId,
    action: "sponsor_campaign.record_prepayment",
    entityType: "sponsor_campaign",
    entityId: id,
    beforeState: serializeAuditCampaignState(before),
    afterState: serializeAuditCampaignState(updated),
    ipHash: context.ipHash ?? null,
    requestId: context.requestId,
  });

  return serializeSponsorCampaignAdmin(updated, {
    includeBilling: context.includeBilling ?? true,
  });
}

export async function updateCampaignStatusAdmin(
  id: string,
  input: UpdateCampaignStatusInput,
  context: AdminMutationContext,
  now = new Date(),
) {
  const before = await campaignsRepository.findCampaignById(id);
  if (!before) {
    throw sponsorCampaignNotFoundError();
  }

  if (input.status === "live" || input.status === "scheduled") {
    validateCampaignReadyForLive(before, now);
  }

  const updated = await campaignsRepository.updateCampaign(id, {
    status: input.status,
  });

  await createAuditLog({
    actorType: "admin",
    actorId: context.actorId,
    action: "sponsor_campaign.status_change",
    entityType: "sponsor_campaign",
    entityId: id,
    beforeState: serializeAuditCampaignState(before),
    afterState: serializeAuditCampaignState(updated),
    ipHash: context.ipHash ?? null,
    requestId: context.requestId,
  });

  return serializeSponsorCampaignAdmin(updated, {
    includeBilling: context.includeBilling ?? true,
  });
}

export async function expireStaleAdSessions(now = new Date()) {
  const cutoff = new Date(now.getTime() - SPONSOR_SESSION_EXPIRY_MS);
  const expiredCount = await sessionsRepository.expireStaleStartedSessions(
    cutoff,
    now,
  );
  return { expiredCount };
}
