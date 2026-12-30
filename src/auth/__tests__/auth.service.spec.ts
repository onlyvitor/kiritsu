import { Test } from '@nestjs/testing';
import { User } from '../../users/domain/entities/user.entity.js';
import { SystemRole } from '../../users/domain/entities/userRole.enum.js';
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from '../../users/domain/password-hasher.js';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '../../users/domain/repository/user.repository.js';
import { AuthService } from '../auth.service.js';
import { ResponseSignInDto } from '../presentation/response-signin.dto.js';
import { SessionStrategy } from '../strategies/session.strategy.js';

describe('AuthService', () => {
  const credentials = { email: 'user@example.com', password: 'test-password' };
  const user = User.fromPersistence({
    id: '01900000-0000-7000-8000-000000000000',
    username: 'test-user',
    email: credentials.email,
    systemRole: SystemRole.USER,
    passwordHash: 'stored-password-hash',
    createdAt: new Date('2026-12-01T10:00:00.000Z'),
    updatedAt: new Date('2026-12-01T10:00:00.000Z'),
    version: 1,
  });
  const findByEmail = vi.fn<UserRepository['findByEmail']>();
  const checkPassword = vi.fn<PasswordHasher['checkPassword']>();
  let service: AuthService;

  beforeEach(async () => {
    findByEmail.mockReset();
    checkPassword.mockReset();
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        SessionStrategy,
        { provide: USER_REPOSITORY, useValue: { findByEmail } },
        { provide: PASSWORD_HASHER, useValue: { checkPassword } },
      ],
    }).compile();
    service = module.get(AuthService);
  });

  describe('signin', () => {
    it('checks the stored password hash and returns the public user data', async () => {
      findByEmail.mockResolvedValue(user);
      checkPassword.mockResolvedValue(true);

      const result = await service.signin(credentials);

      expect(findByEmail).toHaveBeenCalledExactlyOnceWith(credentials.email);
      expect(checkPassword).toHaveBeenCalledExactlyOnceWith(
        credentials.password,
        user.passwordHash,
      );
      expect(result).toBeInstanceOf(ResponseSignInDto);
      expect(result).toEqual({
        id: user.id,
        username: user.username,
        systemRole: user.systemRole,
      });
    });

    it('rejects an unknown email without checking a password', async () => {
      findByEmail.mockResolvedValue(null);

      await expect(service.signin(credentials)).rejects.toMatchObject({
        status: 401,
        message: 'Invalid credentials',
      });
      expect(checkPassword).not.toHaveBeenCalled();
    });

    it('rejects an incorrect password with the same credentials error', async () => {
      findByEmail.mockResolvedValue(user);
      checkPassword.mockResolvedValue(false);

      await expect(service.signin(credentials)).rejects.toMatchObject({
        status: 401,
        message: 'Invalid credentials',
      });
      expect(checkPassword).toHaveBeenCalledOnce();
    });

    it('propagates repository errors without validating a password', async () => {
      const error = new Error('Could not read the user');
      findByEmail.mockRejectedValue(error);

      await expect(service.signin(credentials)).rejects.toBe(error);
      expect(checkPassword).not.toHaveBeenCalled();
    });
  });
});
