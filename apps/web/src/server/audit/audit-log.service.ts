import type { Prisma, AuditActorType } from "@prisma/client";
import { prisma } from "../db/prisma";
import { notFoundError } from "../api/errors";
import {
  findAuditLogById,
  listAuditLogs,
} from "./audit-log.repository";
import type { AuditLogListQuery } from "./audit-log.schemas";
import {
  serializeAuditLogDetail,
  serializeAuditLogSummary,
} from "./audit-log.serializer";

export interface CreateAuditLogInput {
  actorType: AuditActorType;
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  beforeState?: Prisma.InputJsonValue | null;
  afterState?: Prisma.InputJsonValue | null;
  ipHash?: string | null;
  requestId: string;
}

export async function createAuditLog(input: CreateAuditLogInput) {
  return prisma.auditLog.create({
    data: {
      actorType: input.actorType,
      actorId: input.actorId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      beforeState: input.beforeState ?? undefined,
      afterState: input.afterState ?? undefined,
      ipHash: input.ipHash ?? null,
      requestId: input.requestId,
    },
  });
}

export async function getAdminAuditLogs(query: AuditLogListQuery) {
  const skip = (query.page - 1) * query.pageSize;
  const { logs, total } = await listAuditLogs({
    actorType: query.actorType,
    actorId: query.actorId,
    action: query.action,
    entityType: query.entityType,
    entityId: query.entityId,
    from: query.from,
    to: query.to,
    skip,
    take: query.pageSize,
  });

  return {
    auditLogs: logs.map(serializeAuditLogSummary),
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.ceil(total / query.pageSize),
    },
  };
}

export async function getAdminAuditLogById(id: string) {
  const log = await findAuditLogById(id);
  if (!log) {
    throw notFoundError("Audit log not found.");
  }
  return serializeAuditLogDetail(log);
}
