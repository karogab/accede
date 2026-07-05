import { z } from "zod";

export function parseBody<T extends z.ZodTypeAny>(
  schema: T,
  data: unknown,
): z.infer<T> {
  return schema.parse(data) as z.infer<T>;
}

export function safeParseBody<T extends z.ZodTypeAny>(
  schema: T,
  data: unknown,
): z.SafeParseReturnType<unknown, z.infer<T>> {
  return schema.safeParse(data);
}

export const uuidSchema = z.string().uuid();

export const emailSchema = z
  .string()
  .email()
  .transform((value) => value.trim().toLowerCase());
