import { NotNullException } from '../../../../shared/domain/exceptions/notNullParam.exception.js';
import { DuplicateGroupMemberException } from '../../exceptions/duplicateGroupMember.exception.js';
import { UserNotInOrganizationException } from '../../exceptions/userNotInOrganization.exception.js';
import { OrganizationGroup } from '../organizationGroup.entity.js';
import { OrganizationMember } from '../organizationMember.entity.js';

describe('OrganizationGroup entity', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('creates an organization group with a UUIDv7 id and optional description', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));

    const group = OrganizationGroup.create({
      organizationId: 'org-1',
      name: 'Backend Team',
      description: 'Core backend engineers',
    });

    expect(group.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(group.organizationId).toBe('org-1');
    expect(group.name).toBe('Backend Team');
    expect(group.description).toBe('Core backend engineers');
    expect(group.members).toEqual([]);
    expect(group.createdAt).toEqual(new Date('2026-12-01T10:00:00.000Z'));
    expect(group.updatedAt).toEqual(new Date('2026-12-01T10:00:00.000Z'));
  });

  it('rejects empty organizationId or name', () => {
    expect(() =>
      OrganizationGroup.create({
        organizationId: '',
        name: 'Backend',
      }),
    ).toThrow(NotNullException);

    expect(() =>
      OrganizationGroup.create({
        organizationId: 'org-1',
        name: '',
      }),
    ).toThrow(NotNullException);
  });

  it('updates name and description while bumping updatedAt', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));
    const group = OrganizationGroup.create({
      organizationId: 'org-1',
      name: 'Backend',
    });

    vi.setSystemTime(new Date('2026-12-01T11:00:00.000Z'));
    group.changeName('Platform');
    expect(group.name).toBe('Platform');
    expect(group.updatedAt).toEqual(new Date('2026-12-01T11:00:00.000Z'));
    expect(() => group.changeName('')).toThrow(NotNullException);

    vi.setSystemTime(new Date('2026-12-01T12:00:00.000Z'));
    group.changeDescription('Platform engineering');
    expect(group.description).toBe('Platform engineering');
    expect(group.updatedAt).toEqual(new Date('2026-12-01T12:00:00.000Z'));
  });

  it('manages members and enforces organization ownership and uniqueness', () => {
    const group = OrganizationGroup.create({
      organizationId: 'org-1',
      name: 'Backend',
    });

    const validMember = OrganizationMember.create({
      userId: 'user-1',
      organizationId: 'org-1',
    });
    const outsiderMember = OrganizationMember.create({
      userId: 'user-2',
      organizationId: 'org-2',
    });

    const groupMember = group.addMember(validMember);
    expect(groupMember.userId).toBe('user-1');
    expect(groupMember.groupId).toBe(group.id);
    expect(group.members).toHaveLength(1);

    // Rejects duplicate user in same group
    expect(() => group.addMember(validMember)).toThrow(
      DuplicateGroupMemberException,
    );

    // Rejects user from a different organization
    expect(() => group.addMember(outsiderMember)).toThrow(
      UserNotInOrganizationException,
    );

    // Encapsulation: mutating returned array does not mutate internal state
    const snapshot = group.members as unknown as unknown[];
    snapshot.pop();
    expect(group.members).toHaveLength(1);

    group.removeMember('user-1');
    expect(group.members).toHaveLength(0);
  });
});
