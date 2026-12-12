import { Module } from '@nestjs/common';
import { USER_REPOSITORY } from '../domain/repository/user.repository.js';
import { PrismaUserRepository } from '../infrastructure/repository/prisma-user.repository.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  controllers: [UsersController],
  providers: [
    UsersService,
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
  ],
})
export class UsersModule {}
