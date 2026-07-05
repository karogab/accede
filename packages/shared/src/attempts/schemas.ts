import { z } from "zod";
import { dateUtcParamSchema } from "../draws/schemas";

export const listAttemptsQuerySchema = z.object({
  draw: dateUtcParamSchema.optional(),
});

export type ListAttemptsQuery = z.infer<typeof listAttemptsQuerySchema>;
