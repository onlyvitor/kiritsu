import { DomainException } from '../../../../shared/domain/exceptions/domain.exception.js';
import {
  User,
  type UserPersistenceProps,
} from '../../../domain/entities/user.entity.js';
import { SystemRole } from '../../../domain/entities/userRole.enum.js';
import { PrismaUserRepository } from '../prisma-user.repository.js';

// The real db module builds a Postgres client at import time (DATABASE_URL),
// so the whole module is replaced before the repository imports it.
const mocks = vi.hoisted(() => ({
  user: { create: vi.fn(), all: vi.fn(), where: vi.fn() },
  userChain: { delete: vi.fn(), first: vi.fn() },
  txUser: { where: vi.fn() },
  txChain: { update: vi.fn() },
  transaction: vi.fn(),
}));

vi.mock('../../../../prisma/db.js', () => ({
  db: {
    orm: { public: { User: mocks.user } },
    transaction: mocks.transaction,
  },
}));

const userId = '01900000-0000-7000-8000-000000000000';
const otherUserId = '01900000-0000-7000-8000-000000000001';
const createdAt = new Date('2026-12-01T10:00:00.000Z');
const updatedAt = new Date('2026-12-01T12:00:00.000Z');

type UserRow = {
  id: string;
  email: string;
  username: string;
  systemRole: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
  version: number;
};

function userRow(overrides: Partial<UserRow> = {}): UserRow {
  return {
    id: userId,
    email: 'vitor@kiritsu.dev',
    username: 'vitor',
    systemRole: SystemRole.USER,
    passwordHash: 'salt:hash',
    createdAt,
    updatedAt,
    version: 3,
    ...overrides,
  };
}

function loadedUser(overrides: Partial<UserPersistenceProps> = {}): User {
  return User.fromPersistence({
    id: userId,
    email: 'vitor@kiritsu.dev',
    username: 'vitor',
    systemRole: SystemRole.USER,
    passwordHash: 'salt:hash',
    createdAt,
    updatedAt,
    version: 3,
    ...overrides,
  });
}

describe('PrismaUserRepository', () => {
  let repository: PrismaUserRepository;

  beforeEach(() => {
    vi.resetAllMocks();
    mocks.user.where.mockReturnValue(mocks.userChain);
    mocks.txUser.where.mockReturnValue(mocks.txChain);
    mocks.transaction.mockImplementation(
      (
        cb: (tx: { orm: { public: { User: typeof mocks.txUser } } }) => unknown,
      ) => cb({ orm: { public: { User: mocks.txUser } } }),
    );
    repository = new PrismaUserRepository();
  });

  describe('create', () => {
    it('writes every field, including the version, and maps the row back to a User', async () => {
      mocks.user.create.mockResolvedValue(userRow({ version: 1 }));

      const result = await repository.create(loadedUser({ version: 1 }));

      expect(mocks.user.create).toHaveBeenCalledWith({
        id: userId,
        email: 'vitor@kiritsu.dev',
        username: 'vitor',
        systemRole: SystemRole.USER,
        passwordHash: 'salt:hash',
        createdAt,
        updatedAt,
        version: 1,
      });
      expect(result).toBeInstanceOf(User);
      expect(result.id).toBe(userId);
      expect(result.email).toBe('vitor@kiritsu.dev');
      expect(result.username).toBe('vitor');
      expect(result.systemRole).toBe(SystemRole.USER);
      expect(result.passwordHash).toBe('salt:hash');
      expect(result.createdAt).toEqual(createdAt);
      expect(result.updatedAt).toEqual(updatedAt);
      expect(result.version).toBe(1);
    });
  });

  describe('findAll', () => {
    it('maps every row to a User', async () => {
      mocks.user.all.mockResolvedValue([
        userRow(),
        userRow({ id: otherUserId, username: 'ana', email: 'ana@kiritsu.dev' }),
      ]);

      const result = await repository.findAll();

      expect(result).toHaveLength(2);
      expect(result[0]).toBeInstanceOf(User);
      expect(result[0].id).toBe(userId);
      expect(result[0].version).toBe(3);
      expect(result[1].id).toBe(otherUserId);
      expect(result[1].username).toBe('ana');
    });

    it('returns an empty list when the table is empty', async () => {
      mocks.user.all.mockResolvedValue([]);

      await expect(repository.findAll()).resolves.toEqual([]);
    });
  });

  describe('findById', () => {
    it('looks the row up by id and maps it', async () => {
      mocks.userChain.first.mockResolvedValue(userRow());

      const result = await repository.findById(userId);

      expect(mocks.user.where).toHaveBeenCalledWith({ id: userId });
      expect(result).toBeInstanceOf(User);
      expect(result?.version).toBe(3);
    });

    it('returns null when the row does not exist', async () => {
      mocks.userChain.first.mockResolvedValue(null);

      await expect(repository.findById(userId)).resolves.toBeNull();
    });
  });

  describe('findByEmail', () => {
    it('looks the row up by email and maps it', async () => {
      mocks.userChain.first.mockResolvedValue(userRow());

      const result = await repository.findByEmail('vitor@kiritsu.dev');

      expect(mocks.user.where).toHaveBeenCalledWith({
        email: 'vitor@kiritsu.dev',
      });
      expect(result?.id).toBe(userId);
    });

    it('returns null when no row carries the email', async () => {
      mocks.userChain.first.mockResolvedValue(null);

      await expect(
        repository.findByEmail('ninguem@kiritsu.dev'),
      ).resolves.toBeNull();
    });
  });

  describe('update (optimistic lock)', () => {
    it('guards the write with the loaded version and bumps it inside a transaction', async () => {
      const user = loadedUser({ version: 3 });
      user.changeUsername('vitoraf');
      mocks.txChain.update.mockResolvedValue(
        userRow({ username: 'vitoraf', version: 4 }),
      );

      await repository.update(user);

      expect(mocks.transaction).toHaveBeenCalledOnce();
      expect(mocks.txUser.where).toHaveBeenCalledWith({
        id: userId,
        version: 3,
      });
      expect(mocks.txChain.update).toHaveBeenCalledWith({
        email: 'vitor@kiritsu.dev',
        username: 'vitoraf',
        systemRole: SystemRole.USER,
        passwordHash: 'salt:hash',
        updatedAt: user.updatedAt,
        version: 4,
      });
    });

    it('rejects with CONFLICT when the guarded update matches no row', async () => {
      mocks.txChain.update.mockResolvedValue(null);
      const promise = repository.update(loadedUser());

      await expect(promise).rejects.toBeInstanceOf(DomainException);
      await expect(promise).rejects.toMatchObject({ code: 'CONFLICT' });
    });
  });

  describe('delete', () => {
    it('deletes the row by id', async () => {
      mocks.userChain.delete.mockResolvedValue(userRow());

      await repository.delete(loadedUser());

      expect(mocks.user.where).toHaveBeenCalledWith({ id: userId });
      expect(mocks.userChain.delete).toHaveBeenCalledOnce();
    });

    it('rejects with NOT_FOUND when the row is already gone', async () => {
      mocks.userChain.delete.mockResolvedValue(null);
      const promise = repository.delete(loadedUser());

      await expect(promise).rejects.toBeInstanceOf(DomainException);
      await expect(promise).rejects.toMatchObject({ code: 'NOT_FOUND' });
    });
  });

  describe('row mapping guard', () => {
    it('rejects a stored role outside the SystemRole enum with CORRUPTION', async () => {
      mocks.userChain.first.mockResolvedValue(
        userRow({ systemRole: 'SUPERADMIN' }),
      );
      const promise = repository.findById(userId);

      await expect(promise).rejects.toBeInstanceOf(DomainException);
      await expect(promise).rejects.toMatchObject({ code: 'CORRUPTION' });
    });
  });
});
