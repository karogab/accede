import type { AuditActorType, Prisma } from "@prisma/client";
import { prisma } from "../db/prisma";

export interface ListAuditLogsFilter {
  actorType?: AuditActorType;
  actorId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  from?: Date;
  to?: Date;
  skip: number;
  take: number;
}

function buildWhere(filter: ListAuditLogsFilter): Prisma.AuditLogWhereInput {
  const where: Prisma.AuditLogWhereInput = {};
  if (filter.actorType) where.actorType = filter.actorType;
  if (filter.actorId) where.actorId = filter.actorId;
  if (filter.action) where.action = filter.action;
  if (filter.entityType) where.entityType = filter.entityType;
  if (filter.entityId) where.entityId = filter.entityId;
  if (filter.from || filter.to) {
    where.createdAt = {
      ...(filter.from ? { gte: filter.from } : {}),
      ...(filter.to ? { lte: filter.to } : {}),
    };
  }
  return where;
}

export async function listAuditLogs(filter: ListAuditLogsFilter) {
  const where = buildWhere(filter);
  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: filter.skip,
      take: filter.take,
    }),
    prisma.auditLog.count({ where }),
  ]);
  return { logs, total };
}

export async function findAuditLogById(id: string) {
  return prisma.auditLog.findUnique({ where: { id } });
}
