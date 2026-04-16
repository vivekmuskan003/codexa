import { Redis } from '@upstash/redis';
import { logger } from '../utils/logger';

let redis: Redis | null = null;

function getRedis(): Redis {
  if (!redis) {
    if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
      throw new Error('Redis credentials not configured');
    }
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
  }
  return redis;
}

export const redisService = {
  async get<T>(key: string): Promise<T | null> {
    try {
      return await getRedis().get<T>(key);
    } catch (err) {
      logger.error('Redis GET error:', err);
      return null;
    }
  },

  async set(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    try {
      if (ttlSeconds) {
        await getRedis().setex(key, ttlSeconds, value);
      } else {
        await getRedis().set(key, value);
      }
    } catch (err) {
      logger.error('Redis SET error:', err);
    }
  },

  async del(key: string): Promise<void> {
    try {
      await getRedis().del(key);
    } catch (err) {
      logger.error('Redis DEL error:', err);
    }
  },

  async incr(key: string): Promise<number> {
    try {
      return await getRedis().incr(key);
    } catch (err) {
      logger.error('Redis INCR error:', err);
      return 0;
    }
  },

  async expire(key: string, ttlSeconds: number): Promise<void> {
    try {
      await getRedis().expire(key, ttlSeconds);
    } catch (err) {
      logger.error('Redis EXPIRE error:', err);
    }
  },

  async ttl(key: string): Promise<number> {
    try {
      return await getRedis().ttl(key);
    } catch (err) {
      logger.error('Redis TTL error:', err);
      return -1;
    }
  },

  async exists(key: string): Promise<boolean> {
    try {
      const result = await getRedis().exists(key);
      return result === 1;
    } catch (err) {
      logger.error('Redis EXISTS error:', err);
      return false;
    }
  },

  // Admin session management
  async setAdminSession(token: string, adminId: string, ip: string, ttlSeconds = 14400): Promise<void> {
    // Store as plain object — Upstash handles JSON serialization automatically
    await this.set(`admin_session:${token}`, { adminId, ip }, ttlSeconds);
  },

  async getAdminSession(token: string): Promise<{ adminId: string; ip: string } | null> {
    const data = await this.get<{ adminId: string; ip: string } | string>(`admin_session:${token}`);
    if (!data) return null;
    // Upstash may return already-parsed object or a string depending on how it was stored
    if (typeof data === 'object') return data as { adminId: string; ip: string };
    try {
      return JSON.parse(data);
    } catch {
      return null;
    }
  },

  async deleteAdminSession(token: string): Promise<void> {
    await this.del(`admin_session:${token}`);
  },

  async extendAdminSession(token: string, ttlSeconds = 14400): Promise<void> {
    await this.expire(`admin_session:${token}`, ttlSeconds);
  },

  // Usage tracking
  async getDailyUsage(userId: string, feature: string): Promise<number> {
    const today = new Date().toISOString().split('T')[0];
    const key = `usage:${userId}:${feature}:${today}`;
    const val = await this.get<number>(key);
    return val || 0;
  },

  async incrementDailyUsage(userId: string, feature: string): Promise<number> {
    const today = new Date().toISOString().split('T')[0];
    const key = `usage:${userId}:${feature}:${today}`;
    const count = await this.incr(key);
    // Set TTL to end of day + 1 hour buffer
    const now = new Date();
    const endOfDay = new Date(now);
    endOfDay.setUTCHours(25, 0, 0, 0);
    const ttl = Math.floor((endOfDay.getTime() - now.getTime()) / 1000);
    if (count === 1) {
      await this.expire(key, ttl);
    }
    return count;
  },

  // Rate limiting helpers
  async getRateLimit(key: string): Promise<number> {
    const val = await this.get<number>(key);
    return val || 0;
  },

  async incrementRateLimit(key: string, ttlSeconds: number): Promise<number> {
    const count = await this.incr(key);
    if (count === 1) {
      await this.expire(key, ttlSeconds);
    }
    return count;
  },
};
