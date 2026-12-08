import { NotNullException } from '../../../../shared/domain/exceptions/notNullParam.exception.js';
import { OrganizationRole } from '../../enums/organizationRole.enum.js';
import { OrganizationMember } from '../organizationMember.entity.js';

describe('OrganizationMember entity', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('creates an organization member with default MEMBER role', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));

    const member = OrganizationMember.create({
      userId: 'user-1',
      organizationId: 'org-1',
    });

    expect(member.userId).toBe('user-1');
    expect(member.organizationId).toBe('org-1');
    expect(member.role).toBe(OrganizationRole.MEMBER);
    expect(member.createdAt).toEqual(new Date('2026-12-01T10:00:00.000Z'));
    expect(member.updatedAt).toEqual(new Date('2026-12-01T10:00:00.000Z'));
  });

  it('creates an organization member with an explicit role', () => {
    const member = OrganizationMember.create({
      userId: 'user-1',
      organizationId: 'org-1',
      role: OrganizationRole.MANAGER,
    });

    expect(member.role).toBe(OrganizationRole.MANAGER);
  });

  it('rejects empty userId or organizationId', () => {
    expect(() =>
      OrganizationMember.create({
        userId: '',
        organizationId: 'org-1',
      }),
    ).toThrow(NotNullException);

    expect(() =>
      OrganizationMember.create({
        userId: 'user-1',
        organizationId: '',
      }),
    ).toThrow(NotNullException);
  });

  it('changeRole updates role and bumps updatedAt', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));
    const member = OrganizationMember.create({
      userId: 'user-1',
      organizationId: 'org-1',
    });

    vi.setSystemTime(new Date('2026-12-01T11:00:00.000Z'));
    member.changeRole(OrganizationRole.LEAD);

    expect(member.role).toBe(OrganizationRole.LEAD);
    expect(member.updatedAt).toEqual(new Date('2026-12-01T11:00:00.000Z'));
    expect(() => member.changeRole('' as OrganizationRole)).toThrow(
      NotNullException,
    );
  });

  it('fromPersistence rehydrates stored state as-is', () => {
    const createdAt = new Date('2026-12-01T10:00:00.000Z');
    const updatedAt = new Date('2026-12-01T12:00:00.000Z');
    const member = OrganizationMember.fromPersistence({
      userId: 'user-1',
      organizationId: 'org-1',
      role: OrganizationRole.MANAGER,
      createdAt,
      updatedAt,
    });

    expect(member.userId).toBe('user-1');
    expect(member.organizationId).toBe('org-1');
    expect(member.role).toBe(OrganizationRole.MANAGER);
    expect(member.createdAt).toEqual(createdAt);
    expect(member.updatedAt).toEqual(updatedAt);
  });
});
