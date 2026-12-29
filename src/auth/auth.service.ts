import { Injectable } from '@nestjs/common';
import { SessionStrategy } from './strategies/session.strategy.js';
import type { SignInDto } from './presentation/signin.dto.js';

@Injectable()
export class AuthService {
  constructor(private readonly sessionStrategy: SessionStrategy) {}

  signin(credentials: SignInDto) {
    return this.sessionStrategy.login(credentials);
  }
}
