import { Module } from '@nestjs/common';
import { db } from '../../prisma/db.js';
import { USER_REPOSITORY } from '../domain/repository/user.repository.js';
import { PrismaUserRepository } from './repository/prisma-user.repository.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  controllers: [UsersController],
  providers: [
    UsersService,
    {
      provide: USER_REPOSITORY,
      useFactory: () => new PrismaUserRepository(db),
    },
  ],
})
export class UsersModule {}
