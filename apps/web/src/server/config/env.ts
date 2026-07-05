import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().min(1).optional(),
  UPSTASH_REDIS_REST_URL: z.string().url(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1),
  IP_HASH_SECRET: z.string().min(32),
  ADMIN_API_KEY: z.string().optional(),
  AUTH_PROVIDER: z
    .enum(["none", "dev", "clerk", "auth0", "better-auth"])
    .default("none"),
  DEV_AUTH_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  CRON_SECRET: z.string().min(32).optional(),
  TURNSTILE_SECRET_KEY: z.string().optional(),
  TURNSTILE_REQUIRED: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  PAYOUT_MINIMUM_THRESHOLD: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/)
    .optional(),
  RATE_LIMIT_ENABLED: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),
  RATE_LIMIT_FAIL_OPEN: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  SENTRY_DSN: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | undefined;

export function resetEnvCache(): void {
  cachedEnv = undefined;
}

export function getEnv(): Env {
  if (cachedEnv) {
    return cachedEnv;
  }

  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    throw new Error(
      `Invalid environment configuration: ${parsed.error.message}`,
    );
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function isDevelopment(): boolean {
  return getEnv().NODE_ENV === "development";
}

export function isProduction(): boolean {
  return getEnv().NODE_ENV === "production";
}

export function isAdminAuthConfigured(): boolean {
  const env = getEnv();
  return Boolean(env.ADMIN_API_KEY && env.ADMIN_API_KEY.length >= 32);
}

export function isDevAuthAllowed(): boolean {
  const env = getEnv();
  return (
    env.NODE_ENV === "development" &&
    env.DEV_AUTH_ENABLED &&
    env.AUTH_PROVIDER === "dev"
  );
}

export function isTurnstileRequired(): boolean {
  return getEnv().TURNSTILE_REQUIRED;
}

/**
 * Rate limiting is on by default and skipped under NODE_ENV=test so route unit
 * tests never hit a real Redis limiter. Can be disabled via env for local dev.
 */
export function isRateLimitEnabled(): boolean {
  const env = getEnv();
  return env.NODE_ENV !== "test" && env.RATE_LIMIT_ENABLED;
}

/**
 * When the limiter backend (Redis) errors: production fails CLOSED (deny) unless
 * this override is set; non-production fails open with a loud warning.
 */
export function isRateLimitFailOpen(): boolean {
  return getEnv().RATE_LIMIT_FAIL_OPEN;
}

export function getSentryDsn(): string | undefined {
  return getEnv().SENTRY_DSN;
}

export function getTurnstileSecretKey(): string | undefined {
  return getEnv().TURNSTILE_SECRET_KEY;
}

/**
 * Resolve the configured minimum payout threshold. Returns the env value if
 * set, otherwise a dev-only default outside production, and null in production
 * when unset (so no fake legally-approved threshold is implied).
 */
export function getPayoutMinimumThreshold(): string | null {
  const configured = getEnv().PAYOUT_MINIMUM_THRESHOLD;
  if (configured) {
    return configured;
  }
  return isProduction() ? null : "1.00";
}
