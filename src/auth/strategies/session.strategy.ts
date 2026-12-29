import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '../../users/domain/repository/user.repository.js';
import { ResponseSignInDto } from '../presentation/response-signin.dto.js';
import type { SignInDto } from '../presentation/signin.dto.js';
import type { AuthStrategy } from './auth.contract.js';
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from '../../users/domain/password-hasher.js';

@Injectable()
export class SessionStrategy implements AuthStrategy<SignInDto> {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,

    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async login(credentials: SignInDto): Promise<ResponseSignInDto> {
    const user = await this.userRepository.findByEmail(credentials.email);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const check = await this.passwordHasher.checkPassword(
      credentials.password,
      user.passwordHash,
    );

    if (!check) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return ResponseSignInDto.from(user);
  }
}
