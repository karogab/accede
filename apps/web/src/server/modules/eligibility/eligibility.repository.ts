import type { Jurisdiction, LegalDocument, UserProfile } from "@prisma/client";
import { prisma } from "../../db/prisma";
import { REQUIRED_LEGAL_DOCUMENT_SLUGS } from "@accede/shared";

export async function findUserProfile(
  userId: string,
): Promise<UserProfile | null> {
  return prisma.userProfile.findUnique({ where: { userId } });
}

export async function findJurisdictionById(
  id: string,
): Promise<Jurisdiction | null> {
  return prisma.jurisdiction.findUnique({ where: { id } });
}

export async function findJurisdictionByCode(
  code: string,
): Promise<Jurisdiction | null> {
  return prisma.jurisdiction.findUnique({ where: { code } });
}

export async function findJurisdictionForProfile(input: {
  countryCode: string;
  regionCode?: string | null;
}): Promise<Jurisdiction | null> {
  if (input.regionCode) {
    const regionalCode = `${input.countryCode}-${input.regionCode}`;
    const regional = await prisma.jurisdiction.findUnique({
      where: { code: regionalCode },
    });
    if (regional) {
      return regional;
    }
  }

  return prisma.jurisdiction.findFirst({
    where: {
      countryCode: input.countryCode,
      regionCode: input.regionCode ?? null,
    },
    orderBy: { effectiveFrom: "desc" },
  });
}

export async function listPublishedLegalDocuments(input: {
  jurisdictionId: string | null;
  locale?: string;
}): Promise<LegalDocument[]> {
  const locale = input.locale ?? "en";
  const jurisdictionDocs = input.jurisdictionId
    ? await prisma.legalDocument.findMany({
        where: {
          jurisdictionId: input.jurisdictionId,
          status: "published",
          locale,
        },
        orderBy: { publishedAt: "desc" },
      })
    : [];

  const globalDocs = await prisma.legalDocument.findMany({
    where: {
      jurisdictionId: null,
      status: "published",
      locale,
    },
    orderBy: { publishedAt: "desc" },
  });

  const bySlug = new Map<string, LegalDocument>();
  for (const doc of globalDocs) {
    if (!bySlug.has(doc.slug)) {
      bySlug.set(doc.slug, doc);
    }
  }
  for (const doc of jurisdictionDocs) {
    bySlug.set(doc.slug, doc);
  }

  return [...bySlug.values()];
}

export async function getLatestAcceptanceForDocument(
  userId: string,
  legalDocumentId: string,
) {
  return prisma.legalAcceptance.findFirst({
    where: { userId, legalDocumentId },
    orderBy: { acceptedAt: "desc" },
  });
}

export async function findLegalDocumentById(id: string) {
  return prisma.legalDocument.findUnique({ where: { id } });
}

export async function createLegalAcceptance(data: {
  userId: string;
  legalDocumentId: string;
  acceptedAt: Date;
  ipHash?: string | null;
  userAgentHash?: string | null;
  jurisdictionCodeSnapshot: string;
  documentSlugSnapshot: string;
  documentVersionSnapshot: string;
}) {
  return prisma.legalAcceptance.create({ data });
}

export function getRequiredSlugs(): readonly string[] {
  return REQUIRED_LEGAL_DOCUMENT_SLUGS;
}

export async function listJurisdictionsAdmin(options: {
  skip: number;
  take: number;
}) {
  const [jurisdictions, total] = await Promise.all([
    prisma.jurisdiction.findMany({
      orderBy: { code: "asc" },
      skip: options.skip,
      take: options.take,
    }),
    prisma.jurisdiction.count(),
  ]);
  return { jurisdictions, total };
}

export async function createJurisdictionRecord(
  data: Parameters<typeof prisma.jurisdiction.create>[0]["data"],
) {
  return prisma.jurisdiction.create({ data });
}

export async function updateJurisdictionRecord(
  id: string,
  data: Parameters<typeof prisma.jurisdiction.update>[0]["data"],
) {
  return prisma.jurisdiction.update({ where: { id }, data });
}

export async function listLegalDocumentsAdmin(options: {
  jurisdictionId?: string;
  skip: number;
  take: number;
}) {
  const where = options.jurisdictionId
    ? { jurisdictionId: options.jurisdictionId }
    : {};
  const [documents, total] = await Promise.all([
    prisma.legalDocument.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: options.skip,
      take: options.take,
    }),
    prisma.legalDocument.count({ where }),
  ]);
  return { documents, total };
}

export async function createLegalDocumentRecord(
  data: Parameters<typeof prisma.legalDocument.create>[0]["data"],
) {
  return prisma.legalDocument.create({ data });
}

export async function updateLegalDocumentRecord(
  id: string,
  data: Parameters<typeof prisma.legalDocument.update>[0]["data"],
) {
  return prisma.legalDocument.update({ where: { id }, data });
}

export async function listLegalAcceptancesAdmin(options: {
  userId?: string;
  skip: number;
  take: number;
}) {
  const where = options.userId ? { userId: options.userId } : {};
  const [acceptances, total] = await Promise.all([
    prisma.legalAcceptance.findMany({
      where,
      orderBy: { acceptedAt: "desc" },
      skip: options.skip,
      take: options.take,
    }),
    prisma.legalAcceptance.count({ where }),
  ]);
  return { acceptances, total };
}
