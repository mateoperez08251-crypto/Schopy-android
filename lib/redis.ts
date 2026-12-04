/**
 * Server-only Upstash Redis & Ratelimit client for Schopy.
 *
 * SECURITY:
 * - Reads `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` via `Redis.fromEnv()`.
 * - NEVER import this module into Expo/React Native client bundles or use `EXPO_PUBLIC_` variables.
 * - Intended exclusively for backend Cloud Functions, server routes, and Node/TS server scripts.
 */

import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

export const REDIS_PREFIX = 'schopy';

const ephemeralCache = new Map<string, number>();

let _redisClient: Redis | null = null;
let _apiRatelimit: Ratelimit | null = null;
let _strictRatelimit: Ratelimit | null = null;

/**
 * Checks whether Upstash Redis REST credentials are configured in the server environment.
 */
export function isRedisConfigured(): boolean {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  return Boolean(url && token);
}

/**
 * Lazily creates and caches the singleton `Redis.fromEnv()` client.
 */
export function getRedis(): Redis {
  if (!_redisClient) {
    _redisClient = Redis.fromEnv();
  }
  return _redisClient;
}

/**
 * Singleton Upstash Redis client.
 * Uses `Redis.fromEnv()` immediately when credentials exist, or defers initialization
 * until first command invocation so server modules can be imported safely during setup/tests.
 */
export const redis: Redis = isRedisConfigured()
  ? getRedis()
  : new Proxy({} as Redis, {
      get(_target, prop) {
        const client = getRedis();
        const value = Reflect.get(client, prop, client);
        return typeof value === 'function' ? value.bind(client) : value;
      },
    });

/**
 * Builds a consistent namespaced Redis key (e.g., `schopy:products:featured`).
 */
export function schopyKey(...parts: string[]): string {
  const cleanParts = parts
    .map((part) => String(part ?? '').trim())
    .filter((part) => part.length > 0 && part !== REDIS_PREFIX);
  return [REDIS_PREFIX, ...cleanParts].join(':');
}

/**
 * Cache-aside helper relying on `@upstash/redis` automatic JSON serialization.
 */
export async function cacheAside<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const namespacedKey = key.startsWith(`${REDIS_PREFIX}:`) ? key : schopyKey(key);
  const safeTtl = Math.max(1, Math.floor(ttlSeconds));
  const client = getRedis();

  const cached = await client.get<T>(namespacedKey);
  if (cached !== null && cached !== undefined) {
    return cached;
  }

  const fresh = await fetcher();
  if (fresh !== null && fresh !== undefined) {
    await client.set(namespacedKey, fresh, { ex: safeTtl });
  }
  return fresh;
}

/**
 * General API rate limiter: 20 requests per 10-second sliding window.
 */
export function getApiRatelimit(): Ratelimit {
  if (!_apiRatelimit) {
    _apiRatelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(20, '10 s'),
      prefix: '@upstash/ratelimit:schopy:api',
      analytics: true,
      ephemeralCache,
      timeout: 2500,
    });
  }
  return _apiRatelimit;
}

/**
 * Strict auth/checkout rate limiter: 5 requests per 60-second sliding window.
 */
export function getStrictRatelimit(): Ratelimit {
  if (!_strictRatelimit) {
    _strictRatelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(5, '60 s'),
      prefix: '@upstash/ratelimit:schopy:auth',
      analytics: true,
      ephemeralCache,
      timeout: 2500,
    });
  }
  return _strictRatelimit;
}

export const ratelimit: Ratelimit = getApiRatelimit();
export const strictRatelimit: Ratelimit = getStrictRatelimit();

export default redis;

