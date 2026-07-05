import { z } from "zod";
import {
  SPONSOR_CAMPAIGN_COMPLETION_RULES,
  SPONSOR_CAMPAIGN_MEDIA_TYPES,
  SPONSOR_CAMPAIGN_STATUSES,
} from "./constants";

const urlSchema = z.string().url("Must be a valid URL");

const sponsorCampaignBaseSchema = z.object({
  title: z.string().min(1).max(255),
  sponsorName: z.string().min(1).max(255),
  mediaType: z.enum(SPONSOR_CAMPAIGN_MEDIA_TYPES),
  mediaStorageKey: z.string().min(1).optional(),
  mediaUrl: urlSchema.optional(),
  targetUrl: urlSchema,
  startAt: z.string().datetime(),
  endAt: z.string().datetime(),
  durationSeconds: z.number().int().positive(),
  skippable: z.boolean().default(false),
  skippableAfterSeconds: z.number().int().positive().optional(),
  completionRule: z.enum(SPONSOR_CAMPAIGN_COMPLETION_RULES),
  status: z.enum(SPONSOR_CAMPAIGN_STATUSES).optional(),
  priority: z.number().int().default(0),
  prepaymentAmount: z.string().optional(),
  prepaymentCurrency: z.string().length(3).optional(),
  utmCampaign: z.string().max(128).optional(),
});

function refineCampaignRules(
  data: z.infer<typeof sponsorCampaignBaseSchema>,
  ctx: z.RefinementCtx,
  requireMedia = true,
): void {
  if (requireMedia && !data.mediaStorageKey && !data.mediaUrl) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "mediaUrl or mediaStorageKey is required",
      path: ["mediaUrl"],
    });
  }
  if (data.skippable) {
    if (!data.skippableAfterSeconds) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "skippableAfterSeconds is required when skippable is true",
        path: ["skippableAfterSeconds"],
      });
    } else if (data.skippableAfterSeconds > data.durationSeconds) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "skippableAfterSeconds must be <= durationSeconds",
        path: ["skippableAfterSeconds"],
      });
    }
  } else if (data.skippableAfterSeconds !== undefined) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "skippableAfterSeconds must be null when skippable is false",
      path: ["skippableAfterSeconds"],
    });
  }
  if (data.startAt && data.endAt && new Date(data.endAt) <= new Date(data.startAt)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "endAt must be after startAt",
      path: ["endAt"],
    });
  }
}

export const createSponsorCampaignSchema = sponsorCampaignBaseSchema.superRefine(
  (data, ctx) => refineCampaignRules(data, ctx, true),
);

export type CreateSponsorCampaignInput = z.infer<
  typeof createSponsorCampaignSchema
>;

export const updateSponsorCampaignSchema = sponsorCampaignBaseSchema
  .partial()
  .superRefine((data, ctx) => {
    if (data.skippable === true && data.skippableAfterSeconds === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "skippableAfterSeconds is required when skippable is true",
        path: ["skippableAfterSeconds"],
      });
    }
    if (data.skippable === false && data.skippableAfterSeconds !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "skippableAfterSeconds must be null when skippable is false",
        path: ["skippableAfterSeconds"],
      });
    }
    if (
      data.durationSeconds !== undefined &&
      data.skippableAfterSeconds !== undefined &&
      data.skippableAfterSeconds > data.durationSeconds
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "skippableAfterSeconds must be <= durationSeconds",
        path: ["skippableAfterSeconds"],
      });
    }
    if (
      data.startAt &&
      data.endAt &&
      new Date(data.endAt) <= new Date(data.startAt)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "endAt must be after startAt",
        path: ["endAt"],
      });
    }
  });

export type UpdateSponsorCampaignInput = z.infer<
  typeof updateSponsorCampaignSchema
>;

export const recordPrepaymentSchema = z.object({
  prepaymentAmount: z.string(),
  prepaymentCurrency: z.string().length(3),
  prepaymentReceivedAt: z.string().datetime(),
  prepaymentReference: z.string().min(1).max(255),
});

export type RecordPrepaymentInput = z.infer<typeof recordPrepaymentSchema>;

export const updateCampaignStatusSchema = z.object({
  status: z.enum(SPONSOR_CAMPAIGN_STATUSES),
});

export type UpdateCampaignStatusInput = z.infer<
  typeof updateCampaignStatusSchema
>;

export const completeSponsorSessionSchema = z.object({
  skipUsed: z.boolean().default(false),
});

export type CompleteSponsorSessionInput = z.infer<
  typeof completeSponsorSessionSchema
>;

export const sponsorSessionQuerySchema = z.object({
  draw: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "draw must be YYYY-MM-DD")
    .optional(),
});

export const adminCampaignListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(SPONSOR_CAMPAIGN_STATUSES).optional(),
});

export const adminSessionListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(["started", "completed", "invalid", "expired"]).optional(),
  drawId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  campaignId: z.string().uuid().optional(),
});
