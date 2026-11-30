import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { randomBytes } from 'crypto';

@Injectable()
export class SessionService {
  private readonly redis: Redis;
  private readonly logger = new Logger(SessionService.name);

  constructor(config: ConfigService) {
    this.redis = new Redis({
      host: config.get('REDIS_HOST', 'localhost'),
      port: Number(config.get('REDIS_PORT', 6379)),
    });
    this.redis.on('error', (err) => this.logger.error('Redis error', err));
  }

  async create(driverId: number): Promise<string> {
    const sessionId = randomBytes(16).toString('hex');
    await this.redis.setex(`session:${sessionId}`, 3600, String(driverId));
    return sessionId;
  }

  async getDriverId(sessionId: string): Promise<number | null> {
    const id = await this.redis.get(`session:${sessionId}`);
    return id ? Number(id) : null;
  }

  async destroy(sessionId: string): Promise<void> {
    await this.redis.del(`session:${sessionId}`);
  }
}
