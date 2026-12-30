import type { Database } from '../../../prisma/db.js';
import type { Models } from '../../../prisma/contract.d.js';
import { DomainException } from '../../../shared/domain/exceptions/domain.exception.js';
import { OrganizationGroup } from '../../domain/entities/organizationGroup.entity.js';
import {
  OrganizationGroupMember,
  type OrganizationGroupMemberPersistenceProps,
} from '../../domain/entities/organizationGroupMember.entity.js';
import { DuplicateGroupNameException } from '../../domain/exceptions/duplicateGroupName.exception.js';
import { UserNotInOrganizationException } from '../../domain/exceptions/userNotInOrganization.exception.js';
import type { OrganizationGroupRepository } from '../../domain/repository/organizationGroup.repository.js';

type GroupRow = Omit<
  Models.public_OrganizationGroup,
  'organization' | 'members'
>;

function toGroup(
  row: GroupRow & {
    members: readonly OrganizationGroupMemberPersistenceProps[];
  },
) {
  return OrganizationGroup.fromPersistence({
    ...row,
    members: row.members.map((member) =>
      OrganizationGroupMember.fromPersistence(member),
    ),
  });
}

function violates(error: unknown, code: string, constraint: string): boolean {
  if (!error || typeof error !== 'object') return false;
  if (
    'code' in error &&
    error.code === code &&
    'constraint' in error &&
    error.constraint === constraint
  )
    return true;
  return 'cause' in error && violates(error.cause, code, constraint);
}

function rethrowNameConflict(error: unknown): never {
  if (violates(error, '23505', 'OrganizationGroup_organizationId_name_key')) {
    throw new DuplicateGroupNameException(
      'Group name already exists in this organization',
    );
  }
  throw error;
}

export class PrismaOrganizationsGroupsRepository implements OrganizationGroupRepository {
  constructor(private readonly db: Database) {}

  async findById(id: string) {
    const row = await this.db.orm.public.OrganizationGroup.include(
      'members',
      (members) => members,
    )
      .where({
        id,
      })
      .first();
    return row && toGroup(row);
  }

  async findAll() {
    const rows = await this.db.orm.public.OrganizationGroup.include(
      'members',
      (members) => members,
    ).all();
    return rows.map(toGroup);
  }

  async findByOrganizationId(organizationId: string) {
    const rows = await this.db.orm.public.OrganizationGroup.include(
      'members',
      (members) => members,
    )
      .where({
        organizationId,
      })
      .all();
    return rows.map(toGroup);
  }

  async findByMemberId(userId: string) {
    const links = await this.db.orm.public.OrganizationGroupMember.where({
      userId,
    }).all();
    if (!links.length) return [];
    const rows = await this.db.orm.public.OrganizationGroup.include(
      'members',
      (members) => members,
    )
      .where((g) => g.id.in(links.map((link) => link.groupId)))
      .all();
    return rows.map(toGroup);
  }

  async create(entity: OrganizationGroup) {
    try {
      const { id, organizationId, name, description, createdAt, updatedAt } =
        entity;
      const row = await this.db.orm.public.OrganizationGroup.create({
        id,
        organizationId,
        name,
        description,
        createdAt,
        updatedAt,
      });
      return OrganizationGroup.fromPersistence(row);
    } catch (error) {
      rethrowNameConflict(error);
    }
  }

  async update(entity: OrganizationGroup) {
    try {
      const { id, version, name, description, updatedAt } = entity;
      this.requireWrite(
        await this.db.orm.public.OrganizationGroup.where({
          id,
          version,
        }).update({
          name,
          description,
          updatedAt,
          version: version + 1,
        }),
      );
    } catch (error) {
      rethrowNameConflict(error);
    }
  }

  async delete(entity: OrganizationGroup) {
    const { id, version } = entity;
    this.requireWrite(
      await this.db.orm.public.OrganizationGroup.where({
        id,
        version,
      }).delete(),
    );
  }

  private requireWrite(row: GroupRow | null) {
    if (!row)
      throw new DomainException('Group was modified or deleted', 'CONFLICT');
    return row;
  }

  async addMemberToGroup(groupId: string, userId: string, version: number) {
    await this.db.transaction(async (tx) => {
      const group = this.requireWrite(
        await tx.orm.public.OrganizationGroup.where({
          id: groupId,
          version,
        }).update({ version: version + 1, updatedAt: new Date() }),
      );
      const organizationId = group.organizationId;
      const links = tx.orm.public.OrganizationGroupMember;
      if (await links.where({ groupId, userId }).first())
        throw new DomainException(
          'User already belongs to this group',
          'DUPLICATE_GROUP_MEMBER',
        );
      try {
        await links.create({
          groupId,
          userId,
          organizationId,
          createdAt: new Date(),
        });
      } catch (error) {
        if (
          violates(
            error,
            '23503',
            'OrganizationGroupMember_userId_organizationId_fkey',
          )
        )
          throw new UserNotInOrganizationException(
            'User does not belong to this organization',
          );
        throw error;
      }
    });
  }

  async removeMemberFromGroup(
    groupId: string,
    userId: string,
    version: number,
  ) {
    await this.db.transaction(async (tx) => {
      this.requireWrite(
        await tx.orm.public.OrganizationGroup.where({
          id: groupId,
          version,
        }).update({ version: version + 1, updatedAt: new Date() }),
      );
      await tx.orm.public.OrganizationGroupMember.where({
        groupId,
        userId,
      }).delete();
    });
  }
}
