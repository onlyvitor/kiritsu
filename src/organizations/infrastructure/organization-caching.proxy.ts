import { Injectable } from '@nestjs/common';
import { ResponseCache } from '../../shared/infrastructure/cache/response-cache.js';
import { ResponseOrganizationDto } from './dto/response-organizaton.dto.js';

@Injectable()
export class OrganizationCachingProxy {
  constructor(private readonly cache: ResponseCache) {}

  findOne(
    id: string,
    load: () => Promise<ResponseOrganizationDto>,
  ): Promise<ResponseOrganizationDto> {
    return this.cache.getOrLoad(
      this.key(id),
      load,
      ResponseOrganizationDto.deserialize,
    );
  }

  invalidate(id: string): Promise<void> {
    return this.cache.invalidate(this.key(id));
  }

  private key(id: string): string {
    return `organizations:${id.toLowerCase()}`;
  }
}
