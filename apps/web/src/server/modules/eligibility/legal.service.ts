import type { NextRequest } from "next/server";
import {
  getRequiredLegalDocuments,
  previewEligibility,
  profileFromUserProfile,
  resolveUserJurisdiction,
} from "./eligibility.service";
import * as eligibilityRepository from "./eligibility.repository";
import {
  legalDocumentNotFoundError,
  legalDocumentNotPublishedError,
} from "./eligibility.errors";
import { serializeLegalDocumentUser } from "./eligibility.serializer";
import { hashIpAddress, hashUserAgent } from "../../security/ip-hash";
import { getEnv } from "../../config/env";

export async function listApplicableLegalDocuments(input: {
  userId?: string;
  countryCode?: string;
  regionCode?: string | null;
  locale?: string;
}) {
  let jurisdictionId: string | null = null;
  if (input.userId) {
    const profile = await eligibilityRepository.findUserProfile(input.userId);
    if (profile) {
      const jurisdiction = await resolveUserJurisdiction(
        profileFromUserProfile(profile),
      );
      jurisdictionId = jurisdiction?.id ?? null;
    }
  } else if (input.countryCode) {
    const jurisdiction = await resolveUserJurisdiction({
      countryCode: input.countryCode,
      regionCode: input.regionCode ?? null,
      dateOfBirth: null,
      residencyCountryCode: input.countryCode,
      jurisdictionId: null,
    });
    jurisdictionId = jurisdiction?.id ?? null;
  }

  const docs = await eligibilityRepository.listPublishedLegalDocuments({
    jurisdictionId,
    locale: input.locale,
  });

  return docs.map(serializeLegalDocumentUser);
}

export async function recordLegalAcceptances(input: {
  userId: string;
  documentIds: string[];
  request: NextRequest;
  now?: Date;
}) {
  const now = input.now ?? new Date();
  const profile = await eligibilityRepository.findUserProfile(input.userId);
  if (!profile?.countryCode) {
    throw new Error("Profile must include country before legal acceptance");
  }

  const jurisdiction = await resolveUserJurisdiction(
    profileFromUserProfile(profile),
  );
  if (!jurisdiction) {
    throw new Error("Jurisdiction could not be resolved for legal acceptance");
  }

  const env = getEnv();
  const clientIp = input.request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    ?? input.request.headers.get("x-real-ip");
  const ipHash = clientIp
    ? hashIpAddress(clientIp, env.IP_HASH_SECRET)
    : null;
  const userAgent = input.request.headers.get("user-agent");
  const userAgentHash = userAgent
    ? hashUserAgent(userAgent, env.IP_HASH_SECRET)
    : null;

  const accepted = [];

  for (const documentId of input.documentIds) {
    const doc = await eligibilityRepository.findLegalDocumentById(documentId);
    if (!doc) {
      throw legalDocumentNotFoundError();
    }
    if (doc.status !== "published") {
      throw legalDocumentNotPublishedError();
    }

    const record = await eligibilityRepository.createLegalAcceptance({
      userId: input.userId,
      legalDocumentId: doc.id,
      acceptedAt: now,
      ipHash,
      userAgentHash,
      jurisdictionCodeSnapshot: jurisdiction.code,
      documentSlugSnapshot: doc.slug,
      documentVersionSnapshot: doc.version,
    });
    accepted.push(record);
  }

  return {
    acceptedCount: accepted.length,
    jurisdictionCode: jurisdiction.code,
  };
}

export async function getRequiredDocumentsForUser(userId: string) {
  const profile = await eligibilityRepository.findUserProfile(userId);
  if (!profile) {
    return [];
  }
  const jurisdiction = await resolveUserJurisdiction(
    profileFromUserProfile(profile),
  );
  if (!jurisdiction) {
    return [];
  }
  const docs = await getRequiredLegalDocuments(userId, jurisdiction);
  return docs.map(serializeLegalDocumentUser);
}

export { previewEligibility };
