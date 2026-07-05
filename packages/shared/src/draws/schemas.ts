import { z } from "zod";
import {
  DEFAULT_MAX_NUMBER,
  DEFAULT_MIN_NUMBER,
  MAX_RANGE_SPAN,
} from "./constants";

export const dateUtcParamSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "dateUtc must be YYYY-MM-DD");

export const createDrawSchema = z
  .object({
    dateUtc: dateUtcParamSchema,
    minNumber: z.number().int().optional(),
    maxNumber: z.number().int().optional(),
    grossPrizeAmount: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
    grossPrizeCurrency: z
      .string()
      .length(3)
      .regex(/^[A-Z]{3}$/)
      .optional(),
  })
  .superRefine((value, ctx) => {
    const min = value.minNumber ?? DEFAULT_MIN_NUMBER;
    const max = value.maxNumber ?? DEFAULT_MAX_NUMBER;

    if (min >= max) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "minNumber must be less than maxNumber",
        path: ["minNumber"],
      });
    }

    if (max - min + 1 > MAX_RANGE_SPAN) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Range span must not exceed ${MAX_RANGE_SPAN}`,
        path: ["maxNumber"],
      });
    }
  });

export type CreateDrawInput = z.infer<typeof createDrawSchema>;

export const drawIdParamSchema = z.string().uuid();
