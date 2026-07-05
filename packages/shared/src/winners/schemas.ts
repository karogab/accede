import { z } from "zod";
import { WINNER_STATUSES } from "./constants";

export const adminWinnersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  drawId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  status: z.enum(WINNER_STATUSES).optional(),
});

export const adminRankingQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});

export const resultsDateUtcParamSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "dateUtc must be YYYY-MM-DD");
