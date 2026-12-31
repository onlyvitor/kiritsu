import { Injectable } from '@nestjs/common';
import { ResponseCache } from '../../shared/infrastructure/cache/response-cache.js';
import { ResponseUserDTO } from './dto/response-user.dto.js';

@Injectable()
export class UsersCachingProxy {
  constructor(private readonly cache: ResponseCache) {}

  findOne(
    id: string,
    load: () => Promise<ResponseUserDTO>,
  ): Promise<ResponseUserDTO> {
    return this.cache.getOrLoad(
      this.key(id),
      load,
      ResponseUserDTO.deserialize,
    );
  }

  invalidate(id: string): Promise<void> {
    return this.cache.invalidate(this.key(id));
  }

  private key(id: string): string {
    return `users:${id.toLowerCase()}`;
  }
}
