import { randomUUID } from 'node:crypto';
import postgres from '@prisma/orm-postgres/runtime';
import { contract } from '../../../../prisma/db.js';
import { Organization } from '../../../domain/entities/organization.entity.js';
import { OrganizationGroup } from '../../../domain/entities/organizationGroup.entity.js';
import { DuplicateGroupNameException } from '../../../domain/exceptions/duplicateGroupName.exception.js';
import { DuplicateGroupMemberException } from '../../../domain/exceptions/duplicateGroupMember.exception.js';
import { UserNotInOrganizationException } from '../../../domain/exceptions/userNotInOrganization.exception.js';
import { PrismaOrganizationRepository } from '../prisma-organization.repository.js';
import { PrismaOrganizationsGroupsRepository } from '../prisma-organizations-groups.repository.js';

const url = process.env['TEST_DATABASE_URL'];
describe.skipIf(!url)('PostgreSQL group integrity', () => {
  const fixture = async () => {
    const db = postgres({ contract, url: url! });
    const tables = db.orm.public;
    const orgs = new PrismaOrganizationRepository(db);
    const groups = new PrismaOrganizationsGroupsRepository(db);
    const org = await orgs.create(Organization.create({ name: randomUUID() }));
    const users: string[] = [];
    const addUser = async () => {
      const id = randomUUID();
      await tables.User.create({
        id,
        username: id,
        email: id + '@example.test',
        passwordHash: 'fixture',
        systemRole: 'USER',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      users.push(id);
      const current = (await orgs.findByIdWithMembers(org.id))!;
      const member = current.addMember(id);
      await orgs.addMember(current, member);
      return member;
    };
    onTestFinished(async () => {
      await tables.Organization.where({ id: org.id }).delete();
      for (const id of users) await tables.User.where({ id }).delete();
      await db.close();
    });
    const group = await groups.create(org.createGroup({ name: 'team' }));
    return { org, orgs, groups, group, addUser, tables };
  };

  it('scopes duplicate names to the organization on create and rename', async () => {
    const { org, orgs, groups, group } = await fixture();
    const sameName = (organizationId: string) =>
      OrganizationGroup.create({ organizationId, name: group.name });
    await expect(groups.create(sameName(org.id))).rejects.toBeInstanceOf(
      DuplicateGroupNameException,
    );
    const other = await groups.create(org.createGroup({ name: 'other' }));
    other.changeName(group.name);
    await expect(groups.update(other)).rejects.toBeInstanceOf(
      DuplicateGroupNameException,
    );
    const second = await orgs.create(
      Organization.create({ name: randomUUID() }),
    );
    try {
      expect((await groups.create(sameName(second.id))).name).toBe(group.name);
    } finally {
      await orgs.delete(second);
    }
  });

  it('restores every member even when selecting groups by one user', async () => {
    const { org, orgs, groups, group, addUser } = await fixture();
    const first = await addUser();
    const second = await addUser();
    await expect(orgs.delete(org)).rejects.toMatchObject({ code: 'CONFLICT' });
    await groups.addMemberToGroup(group.id, first.userId, 0);
    await groups.addMemberToGroup(group.id, second.userId, 1);
    const find = (rows: OrganizationGroup[]) =>
      rows.find((row) => row.id === group.id);
    for (const loaded of [
      await groups.findById(group.id),
      find(await groups.findAll()),
      find(await groups.findByOrganizationId(org.id)),
      find(await groups.findByMemberId(first.userId)),
    ]) {
      expect(loaded?.members).toHaveLength(2);
      expect(() => loaded!.addMember(second)).toThrow(
        DuplicateGroupMemberException,
      );
    }
  });

  it.each(['add first', 'remove first', 'concurrent'])(
    'cannot leave an orphan on membership removal (%s)',
    async (order) => {
      const { org, groups, group, addUser, tables } = await fixture();
      const { userId } = await addUser();
      const add = () => groups.addMemberToGroup(group.id, userId, 0);
      const remove = async () =>
        tables.OrganizationMember.where({
          userId,
          organizationId: org.id,
        }).delete();
      if (order === 'add first') {
        await add();
        await remove();
      } else if (order === 'remove first') {
        await remove();
        await expect(add()).rejects.toBeInstanceOf(
          UserNotInOrganizationException,
        );
      } else {
        const [addition, removal] = await Promise.allSettled([add(), remove()]);
        expect(removal.status).toBe('fulfilled');
        if (addition.status === 'rejected')
          expect(addition.reason).toBeInstanceOf(
            UserNotInOrganizationException,
          );
      }
      expect(
        await tables.OrganizationGroupMember.where({ groupId: group.id }).all(),
      ).toEqual([]);
      expect(await tables.User.where({ id: userId }).first()).toBeTruthy();
    },
  );
});
