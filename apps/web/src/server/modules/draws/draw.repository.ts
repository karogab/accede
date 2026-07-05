import type { DailyDraw, DrawStatus, Prisma } from "@prisma/client";
import { prisma } from "../../db/prisma";
import { parseDateUtc } from "./draw-time";

export async function findDrawById(id: string): Promise<DailyDraw | null> {
  return prisma.dailyDraw.findUnique({ where: { id } });
}

export async function findDrawByDateUtc(
  dateUtc: string,
): Promise<DailyDraw | null> {
  return prisma.dailyDraw.findUnique({
    where: { dateUtc: parseDateUtc(dateUtc) },
  });
}

export async function listDraws(): Promise<DailyDraw[]> {
  return prisma.dailyDraw.findMany({ orderBy: { dateUtc: "desc" } });
}

export async function createDrawRecord(
  data: Prisma.DailyDrawCreateInput,
): Promise<DailyDraw> {
  return prisma.dailyDraw.create({ data });
}

export async function updateDrawRecord(
  id: string,
  data: Prisma.DailyDrawUpdateInput,
): Promise<DailyDraw> {
  return prisma.dailyDraw.update({ where: { id }, data });
}

export async function findDrawsByStatus(
  status: DrawStatus,
): Promise<DailyDraw[]> {
  return prisma.dailyDraw.findMany({
    where: { status },
    orderBy: { dateUtc: "asc" },
  });
}

export async function updateDrawIfStatus(
  id: string,
  expectedStatus: DrawStatus,
  data: Prisma.DailyDrawUpdateInput,
): Promise<DailyDraw | null> {
  const result = await prisma.dailyDraw.updateMany({
    where: { id, status: expectedStatus },
    data: data as Prisma.DailyDrawUpdateManyMutationInput,
  });

  if (result.count === 0) {
    return null;
  }

  return findDrawById(id);
}
