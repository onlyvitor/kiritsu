import { NotNullException } from '../../../../shared/domain/exceptions/notNullParam.exception.js';
import { TooLongException } from '../../exceptions/tooLong.exception.js';
import type { PasswordHasher } from '../../password-hasher.js';
import { SystemRole } from '../userRole.enum.js';
import { User, type UserPersistenceProps } from '../user.entity.js';

const validProps = {
  email: 'vitor@kiritsu.dev',
  username: 'vitor',
  password: 'original-password',
};

const hasher = {
  hash: vi.fn<PasswordHasher['hash']>(),
  checkPassword: vi.fn<PasswordHasher['checkPassword']>(),
};

const persistedId = '0198a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b';
const createdAt = new Date('2026-12-01T10:00:00.000Z');
const updatedAt = new Date('2026-12-01T12:00:00.000Z');
const laterAt = new Date('2026-12-02T09:00:00.000Z');

const UUID_V7_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function persistedProps(
  overrides: Partial<UserPersistenceProps> = {},
): UserPersistenceProps {
  return {
    id: persistedId,
    email: 'vitor@kiritsu.dev',
    username: 'vitor',
    systemRole: SystemRole.USER,
    passwordHash: 'hashed-password',
    createdAt,
    updatedAt,
    version: 3,
    ...overrides,
  };
}

describe('User entity', () => {
  beforeEach(() => {
    hasher.hash.mockReset().mockResolvedValue('hashed-password');
    hasher.checkPassword.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('create', () => {
    it('exposes the created state through getters', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(createdAt);
      const user = await User.create(validProps, hasher);

      expect(hasher.hash).toHaveBeenCalledWith(validProps.password);
      expect(user.email).toBe(validProps.email);
      expect(user.username).toBe(validProps.username);
      expect(user.passwordHash).toBe('hashed-password');
      expect(user.systemRole).toBe(SystemRole.USER);
      expect(user.createdAt).toEqual(createdAt);
      expect(user.updatedAt).toEqual(createdAt);
    });

    it('starts the optimistic-lock version at 1', async () => {
      const user = await User.create(validProps, hasher);

      expect(user.version).toBe(1);
    });

    it('assigns a fresh UUIDv7 to each user', async () => {
      const user = await User.create(validProps, hasher);
      const other = await User.create(
        { ...validProps, email: 'outro@kiritsu.dev' },
        hasher,
      );

      expect(user.id).toMatch(UUID_V7_PATTERN);
      expect(other.id).toMatch(UUID_V7_PATTERN);
      expect(other.id).not.toBe(user.id);
    });

    it.each([
      ['email', { ...validProps, email: '' }],
      ['username', { ...validProps, username: '' }],
      ['password', { ...validProps, password: '' }],
    ])('rejects an empty %s', async (_field, props) => {
      await expect(User.create(props, hasher)).rejects.toThrow(
        NotNullException,
      );
    });

    it('rejects a username longer than 30 characters', async () => {
      await expect(
        User.create({ ...validProps, username: 'a'.repeat(31) }, hasher),
      ).rejects.toThrow(TooLongException);
    });

    it('accepts a username with exactly 30 characters', async () => {
      const username = 'a'.repeat(30);

      const user = await User.create({ ...validProps, username }, hasher);
      expect(user.username).toBe(username);
    });
  });

  describe('changeEmail', () => {
    it('updates the email and bumps updatedAt, keeping createdAt and version', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(createdAt);
      const user = await User.create(validProps, hasher);

      vi.setSystemTime(updatedAt);
      user.changeEmail('novo@kiritsu.dev');

      expect(user.email).toBe('novo@kiritsu.dev');
      expect(user.updatedAt).toEqual(updatedAt);
      expect(user.createdAt).toEqual(createdAt);
      expect(user.version).toBe(1);
    });

    it('rejects an empty email without touching state', async () => {
      const user = await User.create(validProps, hasher);
      const updatedAtBefore = user.updatedAt;

      expect(() => user.changeEmail('')).toThrow(NotNullException);
      expect(user.email).toBe(validProps.email);
      expect(user.updatedAt).toBe(updatedAtBefore);
    });
  });

  describe('changeUsername', () => {
    it('updates the username and bumps updatedAt', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(createdAt);
      const user = await User.create(validProps, hasher);

      vi.setSystemTime(updatedAt);
      user.changeUsername('vitoraf');

      expect(user.username).toBe('vitoraf');
      expect(user.updatedAt).toEqual(updatedAt);
      expect(user.createdAt).toEqual(createdAt);
    });

    it('accepts a username with exactly 30 characters', async () => {
      const user = await User.create(validProps, hasher);
      const username = 'a'.repeat(30);

      user.changeUsername(username);

      expect(user.username).toBe(username);
    });

    it('rejects an empty username without touching state', async () => {
      const user = await User.create(validProps, hasher);
      const updatedAtBefore = user.updatedAt;

      expect(() => user.changeUsername('')).toThrow(NotNullException);
      expect(user.username).toBe(validProps.username);
      expect(user.updatedAt).toBe(updatedAtBefore);
    });

    it('rejects a username longer than 30 characters without touching state', async () => {
      const user = await User.create(validProps, hasher);
      const updatedAtBefore = user.updatedAt;

      expect(() => user.changeUsername('a'.repeat(31))).toThrow(
        TooLongException,
      );
      expect(user.username).toBe(validProps.username);
      expect(user.updatedAt).toBe(updatedAtBefore);
    });
  });

  describe('changeSystemRole', () => {
    it('updates the role and bumps updatedAt', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(createdAt);
      const user = await User.create(validProps, hasher);

      vi.setSystemTime(updatedAt);
      user.changeSystemRole(SystemRole.ADMIN);

      expect(user.systemRole).toBe(SystemRole.ADMIN);
      expect(user.updatedAt).toEqual(updatedAt);
    });

    it('rejects a falsy role without touching state', async () => {
      const user = await User.create(validProps, hasher);

      expect(() => user.changeSystemRole('' as SystemRole)).toThrow(
        NotNullException,
      );
      expect(user.systemRole).toBe(SystemRole.USER);
    });
  });

  describe('changePassword', () => {
    it('updates the hash and bumps updatedAt', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(createdAt);
      const user = await User.create(validProps, hasher);

      vi.setSystemTime(updatedAt);
      hasher.hash.mockResolvedValueOnce('new-hashed-password');
      await user.changePassword('new-password', hasher);

      expect(user.passwordHash).toBe('new-hashed-password');
      expect(user.updatedAt).toEqual(updatedAt);
    });

    it('rejects an empty password without touching state', async () => {
      const user = await User.create(validProps, hasher);
      const updatedAtBefore = user.updatedAt;

      await expect(user.changePassword('', hasher)).rejects.toThrow(
        NotNullException,
      );
      expect(user.passwordHash).toBe('hashed-password');
      expect(user.updatedAt).toBe(updatedAtBefore);
    });
  });

  describe('checkPassword', () => {
    it.each([true, false])(
      'returns the hasher result %s for a persisted user',
      async (matches) => {
        const user = User.fromPersistence(persistedProps());
        hasher.checkPassword.mockResolvedValue(matches);

        await expect(user.checkPassword('candidate', hasher)).resolves.toBe(
          matches,
        );
        expect(hasher.checkPassword).toHaveBeenCalledWith(
          'candidate',
          'hashed-password',
        );
        expect(hasher.hash).not.toHaveBeenCalled();
      },
    );
  });

  describe('fromPersistence', () => {
    it('rehydrates the stored state as-is, including the version', () => {
      const user = User.fromPersistence(
        persistedProps({ systemRole: SystemRole.ADMIN, version: 7 }),
      );

      expect(user.id).toBe(persistedId);
      expect(user.email).toBe('vitor@kiritsu.dev');
      expect(user.username).toBe('vitor');
      expect(user.systemRole).toBe(SystemRole.ADMIN);
      expect(user.passwordHash).toBe('hashed-password');
      expect(user.createdAt).toEqual(createdAt);
      expect(user.updatedAt).toEqual(updatedAt);
      expect(user.version).toBe(7);
    });
  });

  describe('optimistic-lock version', () => {
    it('never changes while the entity is mutated in memory', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(laterAt);
      const user = User.fromPersistence(persistedProps({ version: 7 }));

      user.changeEmail('novo@kiritsu.dev');
      user.changeUsername('vitoraf');
      user.changeSystemRole(SystemRole.ADMIN);
      hasher.hash.mockResolvedValueOnce('new-hashed-password');
      await user.changePassword('new-password', hasher);

      expect(user.version).toBe(7);
      expect(user.updatedAt).toEqual(laterAt);
      expect(user.createdAt).toEqual(createdAt);
    });
  });
});
