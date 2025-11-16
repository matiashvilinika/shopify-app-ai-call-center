/**
 * Call Session Manager
 * Manages active call sessions in memory (with Redis backing)
 */

import type { CallSession } from './types';
import Redis from 'ioredis';

export class CallSessionManager {
  private sessions = new Map<string, CallSession>();
  private redis?: Redis;

  constructor(redisUrl?: string) {
    if (redisUrl) {
      this.redis = new Redis(redisUrl);
    }
  }

  async createSession(callSid: string, session: Omit<CallSession, 'callSid'>): Promise<void> {
    const fullSession: CallSession = { callSid, ...session };
    this.sessions.set(callSid, fullSession);

    // Store in Redis for persistence
    if (this.redis) {
      await this.redis.setex(
        `call:${callSid}`,
        3600, // 1 hour TTL
        JSON.stringify(fullSession)
      );
    }
  }

  async getSession(callSid: string): Promise<CallSession | null> {
    // Try memory first
    let session = this.sessions.get(callSid);
    
    if (!session && this.redis) {
      // Try Redis
      const data = await this.redis.get(`call:${callSid}`);
      if (data) {
        session = JSON.parse(data);
        this.sessions.set(callSid, session!);
      }
    }

    return session || null;
  }

  async updateSession(callSid: string, updates: Partial<CallSession>): Promise<void> {
    const session = await this.getSession(callSid);
    if (!session) return;

    const updated = { ...session, ...updates };
    this.sessions.set(callSid, updated);

    if (this.redis) {
      await this.redis.setex(
        `call:${callSid}`,
        3600,
        JSON.stringify(updated)
      );
    }
  }

  async endSession(callSid: string): Promise<void> {
    this.sessions.delete(callSid);
    
    if (this.redis) {
      await this.redis.del(`call:${callSid}`);
    }
  }

  async close(): Promise<void> {
    if (this.redis) {
      await this.redis.quit();
    }
  }
}

