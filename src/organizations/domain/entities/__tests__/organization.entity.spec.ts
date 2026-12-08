import { NotNullException } from '../../../../shared/domain/exceptions/notNullParam.exception.js';
import { OrganizationRole } from '../../enums/organizationRole.enum.js';
import { DuplicateGroupMemberException } from '../../exceptions/duplicateGroupMember.exception.js';
import { DuplicateGroupNameException } from '../../exceptions/duplicateGroupName.exception.js';
import { DuplicateOrganizationMemberException } from '../../exceptions/duplicateOrganizationMember.exception.js';
import { OrganizationNotFoundException } from '../../exceptions/organizationNotFound.exception.js';
import { UserNotInOrganizationException } from '../../exceptions/userNotInOrganization.exception.js';
import { Organization } from '../organization.entity.js';

describe('Organization Aggregate Root', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('creates an organization with a UUIDv7 id and empty collections', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));

    const org = Organization.create({ name: 'Kiritsu Corp' });

    expect(org.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(org.name).toBe('Kiritsu Corp');
    expect(org.members).toEqual([]);
    expect(org.groups).toEqual([]);
    expect(org.createdAt).toEqual(new Date('2026-12-01T10:00:00.000Z'));
    expect(org.updatedAt).toEqual(new Date('2026-12-01T10:00:00.000Z'));
  });

  it('rejects empty name on creation and changeName', () => {
    expect(() => Organization.create({ name: '' })).toThrow(NotNullException);

    const org = Organization.create({ name: 'Kiritsu' });
    expect(() => org.changeName('')).toThrow(NotNullException);

    org.changeName('Kiritsu HQ');
    expect(org.name).toBe('Kiritsu HQ');
  });

  it('adds members, prevents duplicates, and updates member roles', () => {
    const org = Organization.create({ name: 'Kiritsu' });

    const member = org.addMember('user-1');
    expect(member.userId).toBe('user-1');
    expect(member.organizationId).toBe(org.id);
    expect(member.role).toBe(OrganizationRole.MEMBER);
    expect(org.members).toHaveLength(1);

    expect(() => org.addMember('user-1')).toThrow(
      DuplicateOrganizationMemberException,
    );

    org.changeMemberRole('user-1', OrganizationRole.MANAGER);
    expect(org.findMember('user-1')?.role).toBe(OrganizationRole.MANAGER);

    expect(() =>
      org.changeMemberRole('non-existent', OrganizationRole.LEAD),
    ).toThrow(UserNotInOrganizationException);
  });

  it('creates groups and enforces unique group names within the organization', () => {
    const org = Organization.create({ name: 'Kiritsu' });

    const backend = org.createGroup({
      name: 'Backend',
      description: 'Backend services',
    });
    const frontend = org.createGroup({ name: 'Frontend' });

    expect(org.groups).toHaveLength(2);
    expect(backend.organizationId).toBe(org.id);

    expect(() => org.createGroup({ name: 'Backend' })).toThrow(
      DuplicateGroupNameException,
    );

    expect(() => org.renameGroup(frontend.id, 'Backend')).toThrow(
      DuplicateGroupNameException,
    );

    org.renameGroup(frontend.id, 'Web Frontend');
    expect(org.groups.find((g) => g.id === frontend.id)?.name).toBe(
      'Web Frontend',
    );
  });

  it('enforces that only organization members can join groups and prevents duplicate group membership', () => {
    const org = Organization.create({ name: 'Kiritsu' });
    org.addMember('user-1');
    const group = org.createGroup({ name: 'Security' });

    // Non-member of the organization cannot be added to group
    expect(() => org.addMemberToGroup(group.id, 'outsider-user')).toThrow(
      UserNotInOrganizationException,
    );

    // Organization member can be added to group
    const groupMember = org.addMemberToGroup(group.id, 'user-1');
    expect(groupMember.userId).toBe('user-1');
    expect(groupMember.groupId).toBe(group.id);
    expect(group.members).toHaveLength(1);

    // Cannot be added twice to the same group
    expect(() => org.addMemberToGroup(group.id, 'user-1')).toThrow(
      DuplicateGroupMemberException,
    );
  });

  it('cascades member removal to all groups in the organization', () => {
    const org = Organization.create({ name: 'Kiritsu' });
    org.addMember('user-1');
    org.addMember('user-2');

    const groupA = org.createGroup({ name: 'Group A' });
    const groupB = org.createGroup({ name: 'Group B' });

    org.addMemberToGroup(groupA.id, 'user-1');
    org.addMemberToGroup(groupA.id, 'user-2');
    org.addMemberToGroup(groupB.id, 'user-1');

    // Removing user-1 from the organization must also remove user-1 from Group A and Group B
    org.removeMember('user-1');

    expect(org.hasMember('user-1')).toBe(false);
    expect(groupA.hasMember('user-1')).toBe(false);
    expect(groupA.hasMember('user-2')).toBe(true);
    expect(groupB.hasMember('user-1')).toBe(false);
  });

  it('removes a group and clears its member associations', () => {
    const org = Organization.create({ name: 'Kiritsu' });
    org.addMember('user-1');
    const group = org.createGroup({ name: 'DevOps' });
    org.addMemberToGroup(group.id, 'user-1');

    org.removeGroup(group.id);

    expect(org.groups).toHaveLength(0);
    expect(group.members).toHaveLength(0);
    expect(() => org.removeGroup(group.id)).toThrow(
      OrganizationNotFoundException,
    );
  });

  it('fromPersistence rehydrates the aggregate root state as-is', () => {
    const createdAt = new Date('2026-12-01T10:00:00.000Z');
    const updatedAt = new Date('2026-12-01T12:00:00.000Z');
    const org = Organization.fromPersistence({
      id: '0198a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b',
      name: 'Kiritsu',
      createdAt,
      updatedAt,
      members: [],
      groups: [],
    });

    expect(org.id).toBe('0198a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b');
    expect(org.name).toBe('Kiritsu');
    expect(org.createdAt).toEqual(createdAt);
    expect(org.updatedAt).toEqual(updatedAt);
  });
});
