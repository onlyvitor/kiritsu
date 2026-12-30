import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { RedisStore } from 'connect-redis';
import session from 'express-session';
import { createClient } from 'redis';
import { AppModule, ObserveInstrument } from './app.module.js';

const SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000;

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
  });
  const config = app.get(ConfigService);
  const redisUrl = config.getOrThrow<string>('SESSION_REDIS_URL');
  const secret = config.getOrThrow<string>('SESSION_SECRET');
  const parsedUrl = URL.parse(redisUrl);

  if (
    !parsedUrl?.hostname ||
    (parsedUrl.protocol !== 'redis:' && parsedUrl.protocol !== 'rediss:')
  ) {
    throw new Error('SESSION_REDIS_URL must be a valid Redis URL');
  }
  if (!secret.trim()) {
    throw new Error('SESSION_SECRET must not be empty');
  }

  const logger = new Logger('SessionRedis');
  let connectedOnce = false;
  const redisClient = createClient({
    url: redisUrl,
    disableOfflineQueue: true,
    socket: {
      reconnectStrategy: (retries) =>
        connectedOnce ? Math.min(100 * 2 ** retries, 3000) : false,
    },
  });
  redisClient.on('error', (error: Error) =>
    logger.error(`Session Redis client error: ${error.message}`),
  );
  await redisClient.connect();
  connectedOnce = true;

  const closeRedis = () => {
    if (redisClient.isOpen) {
      redisClient.destroy();
    }
  };
  app.getHttpServer().once('close', closeRedis);
  app.enableShutdownHooks();

  app.set('trust proxy', 1);
  app.use(
    session({
      name: 'sid',
      secret,
      store: new RedisStore({
        client: redisClient,
        prefix: 'sess:',
        ttl: SESSION_MAX_AGE_MS / 1000,
      }),
      resave: false,
      saveUninitialized: false,
      cookie: {
        maxAge: SESSION_MAX_AGE_MS,
        httpOnly: true,
        sameSite: 'lax',
        secure: config.get<string>('NODE_ENV') === 'production',
      },
    }),
  );

  app.useGlobalPipes(new ValidationPipe());
  try {
    await app.listen(process.env.PORT ?? 3000);
  } catch (error) {
    closeRedis();
    throw error;
  }
}
await bootstrap();
