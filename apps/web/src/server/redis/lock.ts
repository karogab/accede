import { getRedisClient } from "./redis";

const LOCK_TTL_SECONDS = 55;

export async function withRedisLock<T>(
  lockKey: string,
  fn: () => Promise<T>,
): Promise<T | null> {
  try {
    const redis = getRedisClient();
    const acquired = await redis.set(lockKey, "1", {
      nx: true,
      ex: LOCK_TTL_SECONDS,
    });

    if (acquired !== "OK") {
      return null;
    }

    return await fn();
  } catch {
    return await fn();
  }
}
