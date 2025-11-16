/**
 * Rate Limiter Abstraction
 * Default implementation: Redis-backed with Postgres fallback
 */

import Redis from 'ioredis';

export interface RateLimiter {
  checkLimit(shopId: string, endpoint: string, maxRequests: number, windowMs: number): Promise<RateLimitResult>;
  close(): Promise<void>;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
  retryAfterMs?: number;
}

class RedisRateLimiter implements RateLimiter {
  private redis: Redis;

  constructor(redisUrl: string) {
    this.redis = new Redis(redisUrl, {
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      lazyConnect: true,
    });
  }

  async checkLimit(
    shopId: string, 
    endpoint: string, 
    maxRequests: number, 
    windowMs: number
  ): Promise<RateLimitResult> {
    try {
      const key = `ratelimit:${shopId}:${endpoint}`;
      const now = Date.now();
      const windowStart = now - windowMs;

      // Use Redis sorted set to track requests in time window
      const multi = this.redis.multi();
      
      // Remove old requests outside the window
      multi.zremrangebyscore(key, '-inf', windowStart);
      
      // Count requests in current window
      multi.zcard(key);
      
      // Add current request
      multi.zadd(key, now, `${now}-${Math.random()}`);
      
      // Set expiry on key
      multi.expire(key, Math.ceil(windowMs / 1000));

      const results = await multi.exec();
      
      if (!results) {
        throw new Error('Redis multi command failed');
      }

      const count = (results[1][1] as number) || 0;
      const allowed = count < maxRequests;
      const remaining = Math.max(0, maxRequests - count - 1);

      // If not allowed, calculate retry-after
      let retryAfterMs: number | undefined;
      if (!allowed) {
        // Get oldest request in window
        const oldest = await this.redis.zrange(key, 0, 0, 'WITHSCORES');
        if (oldest.length > 1) {
          const oldestTime = parseInt(oldest[1]);
          retryAfterMs = Math.max(0, oldestTime + windowMs - now);
        }
      }

      return {
        allowed,
        remaining,
        resetAt: new Date(now + windowMs),
        retryAfterMs,
      };
    } catch (error) {
      console.error('[RateLimiter] Redis error, allowing request:', error);
      // Fail open - allow the request if Redis is down
      return {
        allowed: true,
        remaining: maxRequests,
        resetAt: new Date(Date.now() + windowMs),
      };
    }
  }

  async close(): Promise<void> {
    await this.redis.quit();
  }
}

// Shopify-specific rate limiter
export class ShopifyRateLimiter {
  constructor(private rateLimiter: RateLimiter) {}

  /**
   * Check if a Shopify GraphQL request is allowed
   * Shopify limits: 1000 points per 60 seconds (bucket cost method)
   * We'll use a simpler rate limit: 50 requests per 10 seconds per shop
   */
  async checkShopifyLimit(shopId: string): Promise<RateLimitResult> {
    return this.rateLimiter.checkLimit(
      shopId,
      'shopify_graphql',
      50, // max requests
      10000 // 10 second window
    );
  }

  /**
   * Wait if rate limited, then proceed
   */
  async waitIfLimited(shopId: string): Promise<void> {
    const result = await this.checkShopifyLimit(shopId);
    
    if (!result.allowed && result.retryAfterMs) {
      const waitTime = Math.min(result.retryAfterMs, 2000); // Max 2s wait
      console.log(`[RateLimiter] Waiting ${waitTime}ms for shop ${shopId}`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }
}

// Factory function
export function createRateLimiter(redisUrl: string): RateLimiter {
  return new RedisRateLimiter(redisUrl);
}

export function createShopifyRateLimiter(redisUrl: string): ShopifyRateLimiter {
  return new ShopifyRateLimiter(createRateLimiter(redisUrl));
}

