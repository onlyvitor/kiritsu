import { NotNullException } from '../../../../shared/domain/exceptions/notNullParam.exception.js';
import { TooLongException } from '../../exceptions/tooLong.exception.js';
import { SystemRole } from '../userRole.enum.js';
import { User } from '../user.entity.js';

const validProps = {
  email: 'vitor@kiritsu.dev',
  username: 'vitor',
  passwordHash: 'hashed-password',
};

describe('User entity', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('exposes the created state through getters', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));
    const user = User.create(validProps);

    expect(user.email).toBe(validProps.email);
    expect(user.username).toBe(validProps.username);
    expect(user.systemRole).toBe(SystemRole.USER);
    expect(user.passwordHash).toBe(validProps.passwordHash);
    expect(user.createdAt).toEqual(new Date('2026-12-01T10:00:00.000Z'));
    expect(user.updatedAt).toEqual(new Date('2026-12-01T10:00:00.000Z'));
  });

  it('changeEmail updates email and bumps updatedAt', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));
    const user = User.create(validProps);

    vi.setSystemTime(new Date('2026-12-01T11:00:00.000Z'));
    user.changeEmail('novo@kiritsu.dev');

    expect(user.email).toBe('novo@kiritsu.dev');
    expect(user.updatedAt).toEqual(new Date('2026-12-01T11:00:00.000Z'));
    expect(() => user.changeEmail('')).toThrow(NotNullException);
  });

  it('changeUsername updates username and keeps the length invariant', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));
    const user = User.create(validProps);

    vi.setSystemTime(new Date('2026-12-01T11:00:00.000Z'));
    user.changeUsername('vitoraf');

    expect(user.username).toBe('vitoraf');
    expect(user.updatedAt).toEqual(new Date('2026-12-01T11:00:00.000Z'));
    expect(() => user.changeUsername('')).toThrow(NotNullException);
    expect(() => user.changeUsername('a'.repeat(31))).toThrow(TooLongException);
  });

  it('changeSystemRole updates the system role', () => {
    const user = User.create(validProps);

    user.changeSystemRole(SystemRole.ADMIN);
    expect(user.systemRole).toBe(SystemRole.ADMIN);
  });

  it('assigns a fresh UUIDv7 at creation', () => {
    const user = User.create(validProps);
    const other = User.create({ ...validProps, email: 'outro@kiritsu.dev' });

    // UUIDv7: version nibble (13th hex char) is '7'.
    expect(user.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(other.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(other.id).not.toBe(user.id);
  });

  it('fromPersistence rehydrates the stored state as-is', () => {
    const createdAt = new Date('2026-12-01T10:00:00.000Z');
    const updatedAt = new Date('2026-12-01T12:00:00.000Z');
    const user = User.fromPersistence({
      id: '0198a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b',
      email: 'vitor@kiritsu.dev',
      username: 'vitor',
      systemRole: SystemRole.ADMIN,
      passwordHash: 'hashed-password',
      createdAt,
      updatedAt,
    });

    expect(user.id).toBe('0198a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b');
    expect(user.email).toBe('vitor@kiritsu.dev');
    expect(user.username).toBe('vitor');
    expect(user.systemRole).toBe(SystemRole.ADMIN);
    expect(user.passwordHash).toBe('hashed-password');
    expect(user.createdAt).toEqual(createdAt);
    expect(user.updatedAt).toEqual(updatedAt);
  });

  it('keeps version at the loaded updatedAt while mutations bump updatedAt', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));
    const loadedAt = new Date('2026-12-01T09:00:00.000Z');
    const user = User.fromPersistence({
      id: '0198a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b',
      email: 'vitor@kiritsu.dev',
      username: 'vitor',
      systemRole: SystemRole.USER,
      passwordHash: 'hashed-password',
      createdAt: loadedAt,
      updatedAt: loadedAt,
    });

    user.changeUsername('vitoraf');

    expect(user.version).toEqual(loadedAt);
    expect(user.updatedAt).toEqual(new Date('2026-12-01T10:00:00.000Z'));
  });

  it('sets version to the creation time on create', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));
    const user = User.create(validProps);

    expect(user.version).toEqual(user.createdAt);
  });

  it('changePasswordHash updates the hash and rejects empty values', () => {
    const user = User.create(validProps);

    user.changePasswordHash('new-hashed-password');
    expect(user.passwordHash).toBe('new-hashed-password');
    expect(() => user.changePasswordHash('')).toThrow(NotNullException);
  });
});
