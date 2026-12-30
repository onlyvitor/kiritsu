import { Module } from '@nestjs/common';
import { UsersModule } from '../users/infrastructure/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { SessionAuthGuard } from './guards/session-auth.guard.js';
import { SessionStrategy } from './strategies/session.strategy.js';

@Module({
  imports: [UsersModule],
  controllers: [AuthController],
  providers: [AuthService, SessionStrategy, SessionAuthGuard],
  exports: [SessionAuthGuard],
})
export class AuthModule {}
