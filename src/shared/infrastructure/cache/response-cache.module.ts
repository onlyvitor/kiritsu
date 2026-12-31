import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ResponseCache } from './response-cache.js';

@Module({
  imports: [ConfigModule],
  providers: [ResponseCache],
  exports: [ResponseCache],
})
export class ResponseCacheModule {}
