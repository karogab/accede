import { z } from "zod";

const moneyString = z
  .string()
  .regex(/^\d+(\.\d{1,2})?$/, "Must be a non-negative amount with up to 2 decimals");

const currencyCode = z
  .string()
  .length(3)
  .regex(/^[A-Z]{3}$/, "Must be a 3-letter ISO currency code");

export const payoutDeductionsSchema = z
  .object({
    taxWithholding: moneyString.optional(),
    fees: moneyString.optional(),
    conversionCost: moneyString.optional(),
    otherDeductions: moneyString.optional(),
    grossAmount: moneyString.optional(),
    currency: currencyCode.optional(),
    minimumThreshold: moneyString.optional(),
    internalNotes: z.string().max(2000).optional(),
  })
  .strict();

export type PayoutDeductionsInput = z.infer<typeof payoutDeductionsSchema>;

export const payoutMarkPaidSchema = z
  .object({
    paidReference: z.string().min(1).max(255),
    internalNotes: z.string().max(2000).optional(),
  })
  .strict();

export type PayoutMarkPaidInput = z.infer<typeof payoutMarkPaidSchema>;

export const payoutRejectSchema = z
  .object({
    rejectionReason: z.string().min(1).max(2000),
    internalNotes: z.string().max(2000).optional(),
    forfeit: z.boolean().default(true),
  })
  .strict();

export type PayoutRejectInput = z.infer<typeof payoutRejectSchema>;

export const winnerForfeitSchema = z
  .object({
    reason: z.string().min(1).max(2000),
    internalNotes: z.string().max(2000).optional(),
  })
  .strict();

export type WinnerForfeitInput = z.infer<typeof winnerForfeitSchema>;

export const payoutNotesSchema = z
  .object({
    internalNotes: z.string().max(2000).optional(),
  })
  .strict();

export type PayoutNotesInput = z.infer<typeof payoutNotesSchema>;

export const adminPayoutListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  status: z
    .enum([
      "pending_winner_response",
      "winner_responded",
      "pending_kyc",
      "kyc_submitted",
      "under_review",
      "approved",
      "paid",
      "rejected",
      "expired",
      "forfeited",
      "zero_net",
    ])
    .optional(),
  userId: z.string().uuid().optional(),
  drawId: z.string().uuid().optional(),
});

export type AdminPayoutListQuery = z.infer<typeof adminPayoutListQuerySchema>;

export const payoutIdParamSchema = z.string().uuid();
export const winnerIdParamSchema = z.string().uuid();
