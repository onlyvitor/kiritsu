import { randomUUID } from 'node:crypto';
import postgres from '@prisma/orm-postgres/runtime';
import { contract } from '../../../../prisma/db.js';
import { Organization } from '../../../domain/entities/organization.entity.js';
import { PrismaOrganizationRepository } from '../prisma-organization.repository.js';
import { PrismaOrganizationsGroupsRepository } from '../prisma-organizations-groups.repository.js';

const url = process.env['TEST_DATABASE_URL'];
describe.skipIf(!url)('PostgreSQL membership concurrency', () => {
  it.each(['organization', 'group'] as const)(
    'guards simultaneous additions to one %s',
    async (target) => {
      const db = postgres({ contract, url: url! });
      const orgs = new PrismaOrganizationRepository(db);
      const groups = new PrismaOrganizationsGroupsRepository(db);
      const org = await orgs.create(
        Organization.create({ name: randomUUID() }),
      );
      const users = [randomUUID(), randomUUID()];
      try {
        for (const id of users) {
          await db.orm.public.User.create({
            id,
            username: id,
            email: id + '@example.test',
            passwordHash: 'fixture',
            systemRole: 'USER',
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
        const group = await groups.create(org.createGroup({ name: 'test' }));
        const prepare = async (userId: string) => {
          if (target === 'group') {
            const snapshot = (await groups.findById(group.id))!;
            return () =>
              groups.addMemberToGroup(group.id, userId, snapshot.version);
          }
          const snapshot = (await orgs.findByIdWithMembers(org.id))!;
          const member = snapshot.addMember(userId);
          return () => orgs.addMember(snapshot, member);
        };
        if (target === 'group') {
          await expect(
            groups.addMemberToGroup(group.id, users[0]!, 0),
          ).rejects.toMatchObject({ code: 'USER_NOT_IN_ORGANIZATION' });
          expect((await groups.findById(group.id))?.version).toBe(0);
          for (const id of users) {
            const current = (await orgs.findByIdWithMembers(org.id))!;
            await orgs.addMember(current, current.addMember(id));
          }
        }
        const writes = await Promise.all(users.map(prepare));
        const results = await Promise.allSettled(
          writes.map((write) => write()),
        );
        const loser = results.findIndex((r) => r.status === 'rejected');
        expect(results[loser]).toMatchObject({
          status: 'rejected',
          reason: { code: 'CONFLICT' },
        });
        expect(results[1 - loser]?.status).toBe('fulfilled');
        const members = async () =>
          target === 'organization'
            ? orgs.findMembersByOrganizationId(org.id)
            : (
                await db.orm.public.OrganizationGroupMember.where({
                  groupId: group.id,
                }).all()
              ).map((m) => m.userId);
        const version = async () =>
          (target === 'organization'
            ? await orgs.findById(org.id)
            : await groups.findById(group.id)
          )?.version;
        expect(await members()).toEqual([users[1 - loser]]);
        expect(await version()).toBe(1);
        await (
          await prepare(users[loser]!)
        )();
        expect((await members()).sort()).toEqual([...users].sort());
        expect(await version()).toBe(2);
      } finally {
        await db.orm.public.Organization.where({ id: org.id }).delete();
        for (const id of users) await db.orm.public.User.where({ id }).delete();
        await db.close();
      }
    },
  );
});
