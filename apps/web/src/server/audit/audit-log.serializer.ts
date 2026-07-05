import type { AuditLog } from "@prisma/client";

export interface AuditLogSummary {
  id: string;
  actorType: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  hasBeforeState: boolean;
  hasAfterState: boolean;
  requestId: string;
  createdAt: string;
}

export interface AuditLogDetail extends AuditLogSummary {
  beforeState: unknown;
  afterState: unknown;
}

/**
 * List serializer. Never returns before/after payloads (they can be large and
 * may reference sensitive-ish operational context) nor the ipHash.
 */
export function serializeAuditLogSummary(log: AuditLog): AuditLogSummary {
  return {
    id: log.id,
    actorType: log.actorType,
    actorId: log.actorId,
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    hasBeforeState: log.beforeState !== null && log.beforeState !== undefined,
    hasAfterState: log.afterState !== null && log.afterState !== undefined,
    requestId: log.requestId,
    createdAt: log.createdAt.toISOString(),
  };
}

/**
 * Detail serializer. Returns before/after payloads (which are written already
 * redacted of secrets, per audit write policy) but still omits the ipHash.
 */
export function serializeAuditLogDetail(log: AuditLog): AuditLogDetail {
  return {
    ...serializeAuditLogSummary(log),
    beforeState: log.beforeState ?? null,
    afterState: log.afterState ?? null,
  };
}
