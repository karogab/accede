import { z } from "zod";

export const apiMetaSchema = z.object({
  requestId: z.string().min(1),
});

export type ApiMeta = z.infer<typeof apiMetaSchema>;

export const apiErrorBodySchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  details: z.record(z.unknown()).optional(),
});

export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>;

export const apiErrorEnvelopeSchema = z.object({
  error: apiErrorBodySchema,
  meta: apiMetaSchema,
});

export type ApiErrorEnvelope = z.infer<typeof apiErrorEnvelopeSchema>;

export function createSuccessEnvelope<T>(
  data: T,
  requestId: string,
): { data: T; meta: ApiMeta } {
  return {
    data,
    meta: { requestId },
  };
}

export function createErrorEnvelope(
  error: ApiErrorBody,
  requestId: string,
): ApiErrorEnvelope {
  return {
    error,
    meta: { requestId },
  };
}

export const healthDataSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  api: z.enum(["ok"]),
  database: z.enum(["ok", "error"]),
  redis: z.enum(["ok", "error"]),
  timestamp: z.string().datetime(),
});

export type HealthData = z.infer<typeof healthDataSchema>;

export const healthResponseSchema = z.object({
  data: healthDataSchema,
  meta: apiMetaSchema,
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
