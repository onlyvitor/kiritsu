import { BadRequestException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import {
  User,
  type UserPersistenceProps,
} from '../../domain/entities/user.entity.js';
import { SystemRole } from '../../domain/entities/userRole.enum.js';
import { DomainException } from '../../../shared/domain/exceptions/domain.exception.js';
import { TooLongException } from '../../domain/exceptions/tooLong.exception.js';
import { UserNotFoundException } from '../../domain/exceptions/userNotFound.exception.js';
import { USER_REPOSITORY } from '../../domain/repository/user.repository.js';
import { PASSWORD_HASHER } from '../../domain/password-hasher.js';
import { BcryptPasswordHasher } from '../passwordHasher.js';
import { ResponseUserDTO } from '../dto/response-user.dto.js';
import { EmailAlreadyInUseException } from '../exceptions/emailAlreadyInUse.exception.js';
import { InvalidUserIdException } from '../exceptions/invalidUserId.exception.js';
import { UsersCachingProxy } from '../users-caching.proxy.js';
import { UsersService } from '../users.service.js';

const userId = '01900000-0000-7000-8000-000000000000';
const otherUserId = '01900000-0000-7000-8000-000000000001';
const passwordHashPattern = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

function persistedUser(overrides: Partial<UserPersistenceProps> = {}): User {
  return User.fromPersistence({
    id: userId,
    email: 'vitor@kiritsu.dev',
    username: 'vitor',
    systemRole: SystemRole.USER,
    passwordHash: 'salt:hash',
    createdAt: new Date('2026-12-01T10:00:00.000Z'),
    updatedAt: new Date('2026-12-01T10:00:00.000Z'),
    version: 1,
    ...overrides,
  });
}

function repositoryMock() {
  return {
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    findAll: vi.fn(),
    findById: vi.fn(),
    findByEmail: vi.fn(),
  };
}

describe('UsersService', () => {
  let service: UsersService;
  let mocks: ReturnType<typeof repositoryMock>;
  const invalidate = vi.fn<UsersCachingProxy['invalidate']>();

  beforeEach(async () => {
    mocks = repositoryMock();
    invalidate.mockReset();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: USER_REPOSITORY, useValue: mocks },
        { provide: PASSWORD_HASHER, useClass: BcryptPasswordHasher },
        {
          provide: UsersCachingProxy,
          useValue: {
            findOne: (_id: string, load: () => Promise<ResponseUserDTO>) =>
              load(),
            invalidate,
          },
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const dto = {
      username: 'vitor',
      email: 'vitor@kiritsu.dev',
      password: 'super-secret-123',
    };

    it('hashes the password, persists the user and returns the response DTO', async () => {
      mocks.findByEmail.mockResolvedValue(null);
      mocks.create.mockImplementation(async (user) => user);

      const result = await service.create(dto);

      expect(mocks.create).toHaveBeenCalledOnce();
      const created = mocks.create.mock.calls[0][0] as User;
      expect(created).toBeInstanceOf(User);
      expect(created.email).toBe(dto.email);
      expect(created.username).toBe(dto.username);
      expect(created.passwordHash).not.toBe(dto.password);
      expect(created.passwordHash).toMatch(passwordHashPattern);
      expect(created.version).toBe(1);
      expect(result).toBeInstanceOf(ResponseUserDTO);
      expect(result).toMatchObject({
        id: created.id,
        username: dto.username,
        email: dto.email,
        systemRole: SystemRole.USER,
      });
    });

    it('does not expose the password hash or the lock version in the response', async () => {
      mocks.findByEmail.mockResolvedValue(null);
      mocks.create.mockImplementation(async (user) => user);

      const result = await service.create(dto);

      expect(result).not.toHaveProperty('passwordHash');
      expect(result).not.toHaveProperty('version');
    });

    it('rejects an email that is already in use', async () => {
      mocks.findByEmail.mockResolvedValue(persistedUser());

      await expect(service.create(dto)).rejects.toBeInstanceOf(
        EmailAlreadyInUseException,
      );
      expect(mocks.create).not.toHaveBeenCalled();
    });

    it('propagates domain validation errors', async () => {
      mocks.findByEmail.mockResolvedValue(null);

      await expect(
        service.create({ ...dto, username: 'a'.repeat(31) }),
      ).rejects.toBeInstanceOf(TooLongException);
      expect(mocks.create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('returns every user mapped to the response DTO', async () => {
      mocks.findAll.mockResolvedValue([
        persistedUser(),
        persistedUser({
          id: otherUserId,
          username: 'ana',
          email: 'ana@kiritsu.dev',
        }),
      ]);

      const result = await service.findAll();

      expect(result).toHaveLength(2);
      expect(result[0]).toMatchObject({ id: userId, username: 'vitor' });
      expect(result[1]).toMatchObject({ id: otherUserId, username: 'ana' });
    });

    it('returns an empty list when there are no users', async () => {
      mocks.findAll.mockResolvedValue([]);

      await expect(service.findAll()).resolves.toEqual([]);
    });
  });

  describe('findOne', () => {
    it('returns the user for a valid id', async () => {
      mocks.findById.mockResolvedValue(persistedUser());

      const result = await service.findOne(userId);

      expect(mocks.findById).toHaveBeenCalledWith(userId);
      expect(result).toMatchObject({ id: userId, username: 'vitor' });
    });

    it('rejects an id that is not a UUIDv7 without hitting the repository', async () => {
      await expect(service.findOne('123')).rejects.toBeInstanceOf(
        InvalidUserIdException,
      );
      expect(mocks.findById).not.toHaveBeenCalled();
    });

    it('rejects a UUID that is not version 7', async () => {
      await expect(
        service.findOne('01900000-0000-4000-8000-000000000000'),
      ).rejects.toBeInstanceOf(InvalidUserIdException);
    });

    it('rejects when the user does not exist', async () => {
      mocks.findById.mockResolvedValue(null);

      await expect(service.findOne(userId)).rejects.toBeInstanceOf(
        UserNotFoundException,
      );
    });
  });

  describe('update', () => {
    it('applies the changes through the entity and persists it', async () => {
      const user = persistedUser();
      mocks.findById.mockResolvedValue(user);
      mocks.findByEmail.mockResolvedValue(null);
      mocks.update.mockResolvedValue(undefined);

      const result = await service.update(userId, {
        username: 'novo',
        email: 'novo@kiritsu.dev',
      });

      expect(user.username).toBe('novo');
      expect(user.email).toBe('novo@kiritsu.dev');
      expect(mocks.update).toHaveBeenCalledWith(user);
      expect(invalidate).toHaveBeenCalledExactlyOnceWith(userId);
      expect(mocks.update).toHaveBeenCalledBefore(invalidate);
      expect(result).toMatchObject({
        username: 'novo',
        email: 'novo@kiritsu.dev',
      });
    });

    it('leaves untouched fields alone when only the username changes', async () => {
      const user = persistedUser();
      mocks.findById.mockResolvedValue(user);
      mocks.update.mockResolvedValue(undefined);

      await service.update(userId, { username: 'novo' });

      expect(user.username).toBe('novo');
      expect(user.email).toBe('vitor@kiritsu.dev');
      expect(user.passwordHash).toBe('salt:hash');
      expect(mocks.findByEmail).not.toHaveBeenCalled();
    });

    it('hashes a new password instead of storing it raw', async () => {
      const user = persistedUser();
      mocks.findById.mockResolvedValue(user);
      mocks.update.mockResolvedValue(undefined);

      await service.update(userId, { password: 'another-secret-123' });

      expect(user.passwordHash).toMatch(passwordHashPattern);
      expect(user.passwordHash).not.toBe('another-secret-123');
      expect(mocks.update).toHaveBeenCalledWith(user);
    });

    it('does not treat keeping the current email as a conflict', async () => {
      const user = persistedUser();
      mocks.findById.mockResolvedValue(user);
      mocks.update.mockResolvedValue(undefined);

      await service.update(userId, { email: user.email });

      expect(mocks.findByEmail).not.toHaveBeenCalled();
      expect(mocks.update).toHaveBeenCalledWith(user);
    });

    it('rejects an email owned by another user', async () => {
      mocks.findById.mockResolvedValue(persistedUser());
      mocks.findByEmail.mockResolvedValue(persistedUser({ id: otherUserId }));

      await expect(
        service.update(userId, { email: 'taken@kiritsu.dev' }),
      ).rejects.toBeInstanceOf(EmailAlreadyInUseException);
      expect(mocks.update).not.toHaveBeenCalled();
    });

    it('propagates domain validation errors', async () => {
      mocks.findById.mockResolvedValue(persistedUser());

      await expect(
        service.update(userId, { username: 'a'.repeat(31) }),
      ).rejects.toBeInstanceOf(TooLongException);
      expect(mocks.update).not.toHaveBeenCalled();
    });

    it('rejects when the user does not exist', async () => {
      mocks.findById.mockResolvedValue(null);

      await expect(
        service.update(userId, { username: 'novo' }),
      ).rejects.toBeInstanceOf(UserNotFoundException);
      expect(mocks.update).not.toHaveBeenCalled();
    });

    it('rejects an id that is not a UUIDv7', async () => {
      await expect(
        service.update('not-a-uuid', { username: 'novo' }),
      ).rejects.toBeInstanceOf(InvalidUserIdException);
      expect(mocks.findById).not.toHaveBeenCalled();
    });

    it('propagates a lost optimistic lock unchanged', async () => {
      mocks.findById.mockResolvedValue(persistedUser());
      const failure = new DomainException('User was modified', 'CONFLICT');
      mocks.update.mockRejectedValue(failure);

      await expect(service.update(userId, { username: 'novo' })).rejects.toBe(
        failure,
      );
      expect(invalidate).not.toHaveBeenCalled();
    });

    it('propagates a user deleted mid-update unchanged', async () => {
      mocks.findById.mockResolvedValue(persistedUser());
      const failure = new DomainException('User does not exist', 'NOT_FOUND');
      mocks.update.mockRejectedValue(failure);

      await expect(service.update(userId, { username: 'novo' })).rejects.toBe(
        failure,
      );
    });

    it('propagates unexpected repository errors unchanged', async () => {
      mocks.findById.mockResolvedValue(persistedUser());
      const failure = new Error('connection lost');
      mocks.update.mockRejectedValue(failure);

      await expect(service.update(userId, { username: 'novo' })).rejects.toBe(
        failure,
      );
    });
  });

  describe('remove', () => {
    it('deletes the user', async () => {
      const user = persistedUser();
      mocks.findById.mockResolvedValue(user);
      mocks.delete.mockResolvedValue(undefined);

      await service.remove(userId);

      expect(mocks.delete).toHaveBeenCalledWith(user);
      expect(invalidate).toHaveBeenCalledExactlyOnceWith(userId);
      expect(mocks.delete).toHaveBeenCalledBefore(invalidate);
    });

    it('rejects when the user does not exist', async () => {
      mocks.findById.mockResolvedValue(null);

      await expect(service.remove(userId)).rejects.toBeInstanceOf(
        UserNotFoundException,
      );
      expect(mocks.delete).not.toHaveBeenCalled();
    });

    it('rejects an id that is not a UUIDv7', async () => {
      await expect(service.remove('123')).rejects.toBeInstanceOf(
        InvalidUserIdException,
      );
      expect(mocks.delete).not.toHaveBeenCalled();
    });

    it('propagates a concurrent deletion unchanged', async () => {
      mocks.findById.mockResolvedValue(persistedUser());
      const failure = new DomainException('User does not exist', 'NOT_FOUND');
      mocks.delete.mockRejectedValue(failure);

      await expect(service.remove(userId)).rejects.toBe(failure);
    });
  });

  describe('application exceptions', () => {
    it('uses the global domain filter for users that are not found', () => {
      const exception = new UserNotFoundException(userId);

      expect(exception).toBeInstanceOf(DomainException);
      expect(exception.code).toBe('NOT_FOUND');
      expect(exception.message).toBe(`User ${userId} not found`);
    });

    it('returns HTTP 400 for duplicate emails and invalid ids', () => {
      const duplicate = new EmailAlreadyInUseException('vitor@kiritsu.dev');
      const invalidId = new InvalidUserIdException('123');

      expect(duplicate).toBeInstanceOf(BadRequestException);
      expect(duplicate.getStatus()).toBe(400);
      expect(invalidId).toBeInstanceOf(BadRequestException);
      expect(invalidId.getStatus()).toBe(400);
    });
  });
});
