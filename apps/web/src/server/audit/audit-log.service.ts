import type { Prisma, AuditActorType } from "@prisma/client";
import { prisma } from "../db/prisma";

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
