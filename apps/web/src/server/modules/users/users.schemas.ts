import { z } from "zod";
import { emailSchema } from "@accede/shared";

export const upsertDevUserSchema = z.object({
  email: emailSchema,
  authProvider: z.string().min(1).max(64),
  authSubject: z.string().min(1).max(255),
  displayName: z.string().min(1).max(255).optional(),
});
