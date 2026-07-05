import type {
  CreateJurisdictionInput,
  CreateLegalDocumentInput,
  UpdateJurisdictionInput,
  UpdateLegalDocumentInput,
} from "@accede/shared";
import type { LegalAcceptance, LegalDocument } from "@prisma/client";
import { createAuditLog } from "../../audit/audit-log.service";
import * as eligibilityRepository from "./eligibility.repository";
import {
  serializeAuditJurisdictionState,
  serializeAuditLegalDocumentState,
  serializeJurisdictionAdmin,
} from "./eligibility.serializer";
import {
  jurisdictionNotFoundError,
  legalDocumentNotFoundError,
} from "./eligibility.errors";

export interface AdminMutationContext {
  requestId: string;
  actorId: string;
  ipHash?: string | null;
}

function mapCreateJurisdictionInput(input: CreateJurisdictionInput) {
  return {
    code: input.code,
    countryCode: input.countryCode,
    regionCode: input.regionCode ?? null,
    name: input.name,
    status: input.status ?? "under_review",
    participationAllowed: input.participationAllowed ?? false,
    sponsorAdAllowed: input.sponsorAdAllowed ?? false,
    minAge: input.minAge ?? 18,
    cashPrizeAllowed: input.cashPrizeAllowed ?? false,
    chancePromotionAllowed: input.chancePromotionAllowed ?? false,
    licenseRequired: input.licenseRequired ?? false,
    licenseObtained: input.licenseObtained ?? false,
    localRepRequired: input.localRepRequired ?? false,
    localRepAvailable: input.localRepAvailable ?? false,
    taxSupported: input.taxSupported ?? false,
    payoutSupported: input.payoutSupported ?? false,
    residentsOnly: input.residentsOnly ?? false,
    requiredLocale: input.requiredLocale ?? null,
    legalDocsRequired: input.legalDocsRequired ?? true,
    legalDocsAvailable: input.legalDocsAvailable ?? false,
    blockedReasonPublic: input.blockedReasonPublic ?? null,
    notes: input.notes ?? null,
    effectiveFrom: input.effectiveFrom ? new Date(input.effectiveFrom) : null,
  };
}

export async function listJurisdictionsAdmin(page: number, pageSize: number) {
  const skip = (page - 1) * pageSize;
  const { jurisdictions, total } =
    await eligibilityRepository.listJurisdictionsAdmin({ skip, take: pageSize });
  return {
    jurisdictions: jurisdictions.map(serializeJurisdictionAdmin),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  };
}

export async function createJurisdictionAdmin(
  input: CreateJurisdictionInput,
  context: AdminMutationContext,
) {
  const created = await eligibilityRepository.createJurisdictionRecord(
    mapCreateJurisdictionInput(input),
  );
  await createAuditLog({
    actorType: "admin",
    actorId: context.actorId,
    action: "jurisdiction.create",
    entityType: "jurisdiction",
    entityId: created.id,
    afterState: serializeAuditJurisdictionState(created),
    ipHash: context.ipHash ?? null,
    requestId: context.requestId,
  });
  return serializeJurisdictionAdmin(created);
}

export async function updateJurisdictionAdmin(
  id: string,
  input: UpdateJurisdictionInput,
  context: AdminMutationContext,
) {
  const before = await eligibilityRepository.findJurisdictionById(id);
  if (!before) {
    throw jurisdictionNotFoundError();
  }

  const updated = await eligibilityRepository.updateJurisdictionRecord(id, {
    ...(input.code !== undefined ? { code: input.code } : {}),
    ...(input.countryCode !== undefined
      ? { countryCode: input.countryCode }
      : {}),
    ...(input.regionCode !== undefined
      ? { regionCode: input.regionCode ?? null }
      : {}),
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(input.participationAllowed !== undefined
      ? { participationAllowed: input.participationAllowed }
      : {}),
    ...(input.sponsorAdAllowed !== undefined
      ? { sponsorAdAllowed: input.sponsorAdAllowed }
      : {}),
    ...(input.minAge !== undefined ? { minAge: input.minAge } : {}),
    ...(input.cashPrizeAllowed !== undefined
      ? { cashPrizeAllowed: input.cashPrizeAllowed }
      : {}),
    ...(input.chancePromotionAllowed !== undefined
      ? { chancePromotionAllowed: input.chancePromotionAllowed }
      : {}),
    ...(input.licenseRequired !== undefined
      ? { licenseRequired: input.licenseRequired }
      : {}),
    ...(input.licenseObtained !== undefined
      ? { licenseObtained: input.licenseObtained }
      : {}),
    ...(input.localRepRequired !== undefined
      ? { localRepRequired: input.localRepRequired }
      : {}),
    ...(input.localRepAvailable !== undefined
      ? { localRepAvailable: input.localRepAvailable }
      : {}),
    ...(input.taxSupported !== undefined
      ? { taxSupported: input.taxSupported }
      : {}),
    ...(input.payoutSupported !== undefined
      ? { payoutSupported: input.payoutSupported }
      : {}),
    ...(input.residentsOnly !== undefined
      ? { residentsOnly: input.residentsOnly }
      : {}),
    ...(input.requiredLocale !== undefined
      ? { requiredLocale: input.requiredLocale ?? null }
      : {}),
    ...(input.legalDocsRequired !== undefined
      ? { legalDocsRequired: input.legalDocsRequired }
      : {}),
    ...(input.legalDocsAvailable !== undefined
      ? { legalDocsAvailable: input.legalDocsAvailable }
      : {}),
    ...(input.blockedReasonPublic !== undefined
      ? { blockedReasonPublic: input.blockedReasonPublic ?? null }
      : {}),
    ...(input.notes !== undefined ? { notes: input.notes ?? null } : {}),
    ...(input.effectiveFrom !== undefined
      ? {
          effectiveFrom: input.effectiveFrom
            ? new Date(input.effectiveFrom)
            : null,
        }
      : {}),
  });

  await createAuditLog({
    actorType: "admin",
    actorId: context.actorId,
    action: "jurisdiction.update",
    entityType: "jurisdiction",
    entityId: updated.id,
    beforeState: serializeAuditJurisdictionState(before),
    afterState: serializeAuditJurisdictionState(updated),
    ipHash: context.ipHash ?? null,
    requestId: context.requestId,
  });

  return serializeJurisdictionAdmin(updated);
}

export async function listLegalDocumentsAdmin(
  page: number,
  pageSize: number,
  jurisdictionId?: string,
) {
  const skip = (page - 1) * pageSize;
  const { documents, total } =
    await eligibilityRepository.listLegalDocumentsAdmin({
      jurisdictionId,
      skip,
      take: pageSize,
    });
  return {
    documents: documents.map((doc: LegalDocument) => ({
      id: doc.id,
      slug: doc.slug,
      jurisdictionId: doc.jurisdictionId,
      locale: doc.locale,
      version: doc.version,
      title: doc.title,
      status: doc.status,
      publishedAt: doc.publishedAt?.toISOString() ?? null,
      requiresReaccept: doc.requiresReaccept,
      createdAt: doc.createdAt.toISOString(),
    })),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  };
}

export async function createLegalDocumentAdmin(
  input: CreateLegalDocumentInput,
  context: AdminMutationContext,
) {
  const created = await eligibilityRepository.createLegalDocumentRecord({
    slug: input.slug,
    jurisdictionId: input.jurisdictionId ?? null,
    locale: input.locale,
    version: input.version,
    title: input.title,
    contentMarkdown: input.contentMarkdown,
    status: input.status ?? "draft",
    requiresReaccept: input.requiresReaccept ?? false,
    publishedAt: input.status === "published" ? new Date() : null,
  });

  await createAuditLog({
    actorType: "admin",
    actorId: context.actorId,
    action: "legal_document.create",
    entityType: "legal_document",
    entityId: created.id,
    afterState: serializeAuditLegalDocumentState(created),
    ipHash: context.ipHash ?? null,
    requestId: context.requestId,
  });

  return created;
}

export async function updateLegalDocumentAdmin(
  id: string,
  input: UpdateLegalDocumentInput,
  context: AdminMutationContext,
) {
  const before = await eligibilityRepository.findLegalDocumentById(id);
  if (!before) {
    throw legalDocumentNotFoundError();
  }

  const updated = await eligibilityRepository.updateLegalDocumentRecord(id, {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.contentMarkdown !== undefined
      ? { contentMarkdown: input.contentMarkdown }
      : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(input.requiresReaccept !== undefined
      ? { requiresReaccept: input.requiresReaccept }
      : {}),
    ...(input.status === "published"
      ? { publishedAt: new Date() }
      : {}),
  });

  await createAuditLog({
    actorType: "admin",
    actorId: context.actorId,
    action: "legal_document.update",
    entityType: "legal_document",
    entityId: updated.id,
    beforeState: serializeAuditLegalDocumentState(before),
    afterState: serializeAuditLegalDocumentState(updated),
    ipHash: context.ipHash ?? null,
    requestId: context.requestId,
  });

  return updated;
}

export async function listLegalAcceptancesAdmin(
  page: number,
  pageSize: number,
  userId?: string,
) {
  const skip = (page - 1) * pageSize;
  const { acceptances, total } =
    await eligibilityRepository.listLegalAcceptancesAdmin({
      userId,
      skip,
      take: pageSize,
    });
  return {
    acceptances: acceptances.map((item: LegalAcceptance) => ({
      id: item.id,
      userId: item.userId,
      legalDocumentId: item.legalDocumentId,
      acceptedAt: item.acceptedAt.toISOString(),
      jurisdictionCodeSnapshot: item.jurisdictionCodeSnapshot,
      documentSlugSnapshot: item.documentSlugSnapshot,
      documentVersionSnapshot: item.documentVersionSnapshot,
    })),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  };
}
