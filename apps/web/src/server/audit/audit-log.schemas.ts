import { z } from "zod";

export const auditLogListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  actorType: z.enum(["admin", "system", "user"]).optional(),
  actorId: z.string().uuid().optional(),
  action: z.string().min(1).max(128).optional(),
  entityType: z.string().min(1).max(64).optional(),
  entityId: z.string().uuid().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export type AuditLogListQuery = z.infer<typeof auditLogListQuerySchema>;

export const auditLogIdParamSchema = z.string().uuid();
