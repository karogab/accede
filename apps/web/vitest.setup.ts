import { config } from "dotenv";
import path from "node:path";

config({ path: path.resolve(__dirname, "../../.env") });
config({ path: path.resolve(__dirname, "../../.env.local"), override: true });
config({ path: path.resolve(__dirname, ".env.local"), override: true });

if (!process.env.NODE_ENV) {
  Object.assign(process.env, { NODE_ENV: "test" });
}

process.env.DATABASE_URL ??= "postgresql://placeholder:placeholder@localhost/placeholder";
process.env.DIRECT_URL ??= process.env.DATABASE_URL;
process.env.UPSTASH_REDIS_REST_URL ??= "https://placeholder.upstash.io";
process.env.UPSTASH_REDIS_REST_TOKEN ??=
  "placeholder-upstash-token-for-unit-tests-only";
process.env.IP_HASH_SECRET ??=
  "test-ip-hash-secret-minimum-32-characters-long";
process.env.AUTH_PROVIDER ??= "none";
process.env.DEV_AUTH_ENABLED ??= "false";
process.env.CRON_SECRET ??=
  "test-cron-secret-minimum-32-characters-long";
