import type { Prisma, SponsorCampaign, SponsorCampaignStatus } from "@prisma/client";
import { prisma } from "../../db/prisma";

export async function findCampaignById(
  id: string,
): Promise<SponsorCampaign | null> {
  return prisma.sponsorCampaign.findUnique({ where: { id } });
}

export async function findLiveCampaign(now: Date): Promise<SponsorCampaign | null> {
  return prisma.sponsorCampaign.findFirst({
    where: {
      status: "live",
      prepaymentReceivedAt: { not: null },
      startAt: { lte: now },
      endAt: { gte: now },
      OR: [{ mediaUrl: { not: null } }, { mediaStorageKey: { not: null } }],
    },
    orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
  });
}

export async function createCampaign(
  data: Prisma.SponsorCampaignCreateInput,
): Promise<SponsorCampaign> {
  return prisma.sponsorCampaign.create({ data });
}

export async function updateCampaign(
  id: string,
  data: Prisma.SponsorCampaignUpdateInput,
): Promise<SponsorCampaign> {
  return prisma.sponsorCampaign.update({ where: { id }, data });
}

export async function listCampaignsAdmin(options: {
  status?: SponsorCampaignStatus;
  skip: number;
  take: number;
}): Promise<{ campaigns: SponsorCampaign[]; total: number }> {
  const where: Prisma.SponsorCampaignWhereInput = {};
  if (options.status) {
    where.status = options.status;
  }

  const [campaigns, total] = await Promise.all([
    prisma.sponsorCampaign.findMany({
      where,
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
      skip: options.skip,
      take: options.take,
    }),
    prisma.sponsorCampaign.count({ where }),
  ]);

  return { campaigns, total };
}
