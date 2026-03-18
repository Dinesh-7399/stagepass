/**
 * Sliding window rate limiter using Redis ZSET.
 *
 * How it works:
 *   - Each request adds a timestamped entry to a ZSET keyed by IP (or user ID).
 *   - Entries older than `windowMs` are removed.
 *   - If the remaining count exceeds `max`, the request is rejected with 429.
 *
 * This matches the algorithm spec in PROJECT_CONTEXT.md.
 *
 * Usage:
 *   // 100 requests per 15 minutes for general routes
 *   router.use(rateLimiter({ windowMs: 15 * 60 * 1000, max: 100 }));
 *
 *   // 5 requests per minute for auth endpoints
 *   router.use(rateLimiter({ windowMs: 60 * 1000, max: 5, keyPrefix: "rl:auth" }));
 */

import type { Request, Response, NextFunction } from "express";
import { redis } from "../config/redis.js";
import { RateLimitError } from "../lib/errors.js";

interface RateLimiterOptions {
  /** Time window in milliseconds. Default: 15 minutes */
  windowMs?: number;
  /** Max requests per window. Default: 100 */
  max?: number;
  /** Redis key prefix. Default: "rl:" */
  keyPrefix?: string;
  /** Custom key generator. Default: uses IP address */
  keyGenerator?: (req: Request) => string;
}

export function rateLimiter(options: RateLimiterOptions = {}) {
  const {
    windowMs = 15 * 60 * 1000,
    max = 100,
    keyPrefix = "rl:",
    keyGenerator,
  } = options;

  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const identifier = keyGenerator
        ? keyGenerator(req)
        : req.ip ?? req.socket.remoteAddress ?? "unknown";

      const key = `${keyPrefix}${identifier}`;
      const now = Date.now();
      const windowStart = now - windowMs;

      // Atomic pipeline: remove old entries, add new entry, count, set TTL
      const pipeline = redis.pipeline();
      pipeline.zremrangebyscore(key, 0, windowStart);   // remove expired
      pipeline.zadd(key, now, `${now}:${Math.random()}`); // add current request
      pipeline.zcard(key);                                // count in window
      pipeline.pexpire(key, windowMs);                    // auto-cleanup

      const results = await pipeline.exec();

      // results[2] is the ZCARD result: [error, count]
      const count = (results?.[2]?.[1] as number) ?? 0;

      // Set rate limit headers
      res.setHeader("X-RateLimit-Limit", max);
      res.setHeader("X-RateLimit-Remaining", Math.max(0, max - count));
      res.setHeader("X-RateLimit-Reset", Math.ceil((now + windowMs) / 1000));

      if (count > max) {
        next(new RateLimitError("Too many requests, please try again later"));
        return;
      }

      next();
    } catch (err) {
      // If Redis is down, allow the request through (fail-open)
      console.error("[RateLimiter] Redis error, failing open:", err);
      next();
    }
  };
}
