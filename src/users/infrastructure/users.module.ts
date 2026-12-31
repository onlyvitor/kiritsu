import { Module } from '@nestjs/common';
import { db } from '../../prisma/db.js';
import { ResponseCacheModule } from '../../shared/infrastructure/cache/response-cache.module.js';
import { PASSWORD_HASHER } from '../domain/password-hasher.js';
import { USER_REPOSITORY } from '../domain/repository/user.repository.js';
import { BcryptPasswordHasher } from './passwordHasher.js';
import { PrismaUserRepository } from './repository/prisma-user.repository.js';
import { UsersCachingProxy } from './users-caching.proxy.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [ResponseCacheModule],
  controllers: [UsersController],
  exports: [USER_REPOSITORY, PASSWORD_HASHER],
  providers: [
    UsersService,
    UsersCachingProxy,
    { provide: PASSWORD_HASHER, useClass: BcryptPasswordHasher },
    {
      provide: USER_REPOSITORY,
      useFactory: () => new PrismaUserRepository(db),
    },
  ],
})
export class UsersModule {}
