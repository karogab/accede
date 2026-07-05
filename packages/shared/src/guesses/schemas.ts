import { z } from "zod";
import { dateUtcParamSchema } from "../draws/schemas";

export const submitGuessSchema = z.object({
  attemptTokenId: z.string().uuid(),
  guessNumber: z.number().int(),
});

export type SubmitGuessInput = z.infer<typeof submitGuessSchema>;

export const listGuessesQuerySchema = z.object({
  draw: dateUtcParamSchema.optional(),
});

export type ListGuessesQuery = z.infer<typeof listGuessesQuerySchema>;
