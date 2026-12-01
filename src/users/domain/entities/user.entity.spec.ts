import { NotNullException } from '../exceptions/notNullParam.exception.js';
import { TooLongException } from '../exceptions/tooLong.exception.js';
import { OrganizationRole, SystemRole } from './userRole.enum.js';
import { User } from './user.entity.js';

const validProps = {
  email: 'vitor@kiritsu.dev',
  username: 'vitor',
  organizationRole: OrganizationRole.MEMBER,
  systemRole: SystemRole.USER,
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
    expect(user.organizationRole).toBe(OrganizationRole.MEMBER);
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

  it('changeOrganizationRole and changeSystemRole update the roles', () => {
    const user = User.create(validProps);

    user.changeOrganizationRole(OrganizationRole.LEAD);
    expect(user.organizationRole).toBe(OrganizationRole.LEAD);

    user.changeSystemRole(SystemRole.ADMIN);
    expect(user.systemRole).toBe(SystemRole.ADMIN);
  });

  it('changePasswordHash updates the hash and rejects empty values', () => {
    const user = User.create(validProps);

    user.changePasswordHash('new-hashed-password');
    expect(user.passwordHash).toBe('new-hashed-password');
    expect(() => user.changePasswordHash('')).toThrow(NotNullException);
  });
});
