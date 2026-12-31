import {
  Injectable,
  Logger,
  type OnApplicationShutdown,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from 'redis';

const KEY_PREFIX = 'kiritsu:cache:v1:';
const TTL_MS = 60_000;

@Injectable()
export class ResponseCache implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(ResponseCache.name);
  private readonly client?: ReturnType<typeof createClient>;

  constructor(config: ConfigService) {
    const url = config.get<string>('CACHE_REDIS_URL')?.trim();
    if (url) {
      try {
        this.client = createClient({
          url,
          disableOfflineQueue: true,
          commandOptions: { timeout: 100, rejectInFlight: true },
        });
      } catch {
        this.logger.warn('Could not configure Redis cache');
        return;
      }
      this.client.on('error', () =>
        this.logger.warn('Redis cache connection error'),
      );
    }
  }

  onModuleInit(): void {
    void this.client?.connect().catch(() => {
      this.logger.warn('Could not connect to Redis cache');
    });
  }

  onApplicationShutdown(): void {
    if (this.client?.isOpen) {
      this.client.destroy();
    }
  }

  async getOrLoad<T>(
    key: string,
    load: () => Promise<T>,
    deserialize: (value: string) => T,
  ): Promise<T> {
    if (!this.client?.isReady) {
      return load();
    }

    const redisKey = KEY_PREFIX + key;
    const startedAt = performance.now();
    try {
      const value = await this.client.get(redisKey);
      if (value !== null) {
        return deserialize(value);
      }
    } catch {
      this.logger.debug('Could not read cached response');
    }

    const response = await load();
    const remainingTtl = TTL_MS - Math.ceil(performance.now() - startedAt);
    if (remainingTtl > 0) {
      try {
        await this.client.set(redisKey, JSON.stringify(response), {
          condition: 'NX',
          expiration: { type: 'PX', value: remainingTtl },
        });
      } catch {
        this.logger.debug('Could not cache response');
      }
    }
    return response;
  }

  async invalidate(key: string): Promise<void> {
    if (this.client) {
      try {
        await this.client.del(KEY_PREFIX + key);
      } catch {
        this.logger.warn('Could not invalidate cached response');
      }
    }
  }
}
