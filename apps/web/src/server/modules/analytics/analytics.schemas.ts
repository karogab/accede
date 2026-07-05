import { z } from "zod";

/**
 * Report period is bounded server-side. `from`/`to` are inclusive UTC instants;
 * when omitted the service applies a safe default window.
 */
export const campaignReportQuerySchema = z
  .object({
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
  })
  .refine((v) => !v.from || !v.to || v.from <= v.to, {
    message: "`from` must be before or equal to `to`",
    path: ["from"],
  });

export type CampaignReportQuery = z.infer<typeof campaignReportQuerySchema>;

export const analyticsSummaryQuerySchema = z
  .object({
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(25),
  })
  .refine((v) => !v.from || !v.to || v.from <= v.to, {
    message: "`from` must be before or equal to `to`",
    path: ["from"],
  });

export type AnalyticsSummaryQuery = z.infer<typeof analyticsSummaryQuerySchema>;

export const campaignIdParamSchema = z.string().uuid();
