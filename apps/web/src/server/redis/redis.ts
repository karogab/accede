import { Redis } from "@upstash/redis";
import { getEnv } from "../config/env";

const globalForRedis = globalThis as unknown as {
  upstashRedis: Redis | undefined;
};

export function getRedisClient(): Redis {
  if (globalForRedis.upstashRedis) {
    return globalForRedis.upstashRedis;
  }

  const env = getEnv();
  const client = new Redis({
    url: env.UPSTASH_REDIS_REST_URL,
    token: env.UPSTASH_REDIS_REST_TOKEN,
  });

  globalForRedis.upstashRedis = client;
  return client;
}

export async function checkRedisConnection(): Promise<boolean> {
  try {
    const pong = await getRedisClient().ping();
    return pong === "PONG";
  } catch {
    return false;
  }
}
