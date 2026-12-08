import { NotNullException } from '../../../../shared/domain/exceptions/notNullParam.exception.js';
import { OrganizationGroupMember } from '../organizationGroupMember.entity.js';

describe('OrganizationGroupMember entity', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('creates a group member with required ids and timestamp', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));

    const groupMember = OrganizationGroupMember.create({
      groupId: 'group-1',
      userId: 'user-1',
      organizationId: 'org-1',
    });

    expect(groupMember.groupId).toBe('group-1');
    expect(groupMember.userId).toBe('user-1');
    expect(groupMember.organizationId).toBe('org-1');
    expect(groupMember.createdAt).toEqual(new Date('2026-12-01T10:00:00.000Z'));
  });

  it('rejects empty groupId, userId, or organizationId', () => {
    expect(() =>
      OrganizationGroupMember.create({
        groupId: '',
        userId: 'user-1',
        organizationId: 'org-1',
      }),
    ).toThrow(NotNullException);

    expect(() =>
      OrganizationGroupMember.create({
        groupId: 'group-1',
        userId: '',
        organizationId: 'org-1',
      }),
    ).toThrow(NotNullException);

    expect(() =>
      OrganizationGroupMember.create({
        groupId: 'group-1',
        userId: 'user-1',
        organizationId: '',
      }),
    ).toThrow(NotNullException);
  });

  it('fromPersistence rehydrates stored state as-is', () => {
    const createdAt = new Date('2026-12-01T10:00:00.000Z');
    const groupMember = OrganizationGroupMember.fromPersistence({
      groupId: 'group-1',
      userId: 'user-1',
      organizationId: 'org-1',
      createdAt,
    });

    expect(groupMember.groupId).toBe('group-1');
    expect(groupMember.userId).toBe('user-1');
    expect(groupMember.organizationId).toBe('org-1');
    expect(groupMember.createdAt).toEqual(createdAt);
  });
});
