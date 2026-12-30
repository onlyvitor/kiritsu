import { OrganizationAlreadyExistsException } from '../exceptions/organizationAlreadyExists.exception.js';
import type { Models } from '../../../prisma/contract.d.js';
import type { Database } from '../../../prisma/db.js';
import { DomainException } from '../../../shared/domain/exceptions/domain.exception.js';
import { Organization } from '../../domain/entities/organization.entity.js';
import { OrganizationMember } from '../../domain/entities/organizationMember.entity.js';
import { OrganizationRole } from '../../domain/enums/organizationRole.enum.js';
import type { OrganizationRepository } from '../../domain/repository/organization.repository.js';

type PersistedOrganizationRow = Omit<
  Models.public_Organization,
  'groupMembers' | 'groups' | 'members'
>;

export class PrismaOrganizationRepository implements OrganizationRepository {
  constructor(private readonly db: Database) {}

  async create(entity: Organization): Promise<Organization> {
    try {
      const row = await this.db.orm.public.Organization.create({
        id: entity.id,
        name: entity.name,
        createdAt: entity.createdAt,
        updatedAt: entity.updatedAt,
      });
      return this.toOrganization(row);
    } catch (error) {
      this.rethrowWriteError(error);
    }
  }

  async update(entity: Organization): Promise<void> {
    try {
      await this.db.transaction(async (tx) => {
        const row = await tx.orm.public.Organization.where({
          id: entity.id,
          version: entity.version,
        }).update({
          version: entity.version + 1,
          name: entity.name,
          updatedAt: entity.updatedAt,
        });

        if (!row) {
          throw new DomainException(
            `Organization ${entity.id} was modified or deleted`,
            'CONFLICT',
          );
        }
      });
    } catch (error) {
      this.rethrowWriteError(error);
    }
  }

  private rethrowWriteError(error: unknown): never {
    if (this.databaseErrorCode(error) === '23505') {
      throw new OrganizationAlreadyExistsException(
        'Organization with this name already exists',
      );
    }
    throw error;
  }

  async delete(entity: Organization): Promise<void> {
    const row = await this.db.orm.public.Organization.where({
      id: entity.id,
      version: entity.version,
    }).delete();
    if (!row) {
      throw new DomainException(
        `Organization ${entity.id} was modified or deleted`,
        'CONFLICT',
      );
    }
  }

  async findAll(): Promise<Organization[]> {
    const rows = await this.db.orm.public.Organization.all();
    return rows.map((row) => this.toOrganization(row));
  }

  async findById(id: string): Promise<Organization | null> {
    const row = await this.db.orm.public.Organization.where({ id }).first();
    return row ? this.toOrganization(row) : null;
  }

  async findByIdWithMembers(id: string): Promise<Organization | null> {
    const row = await this.db.orm.public.Organization.where({ id }).first();
    if (!row) return null;

    const memberRows = await this.db.orm.public.OrganizationMember.where({
      organizationId: id,
    }).all();
    const members = memberRows.map((memberRow) => {
      if (
        !Object.values(OrganizationRole).includes(
          memberRow.role as OrganizationRole,
        )
      ) {
        throw new DomainException(
          `Invalid role for organization member ${memberRow.userId}`,
          'CORRUPTION',
        );
      }
      return OrganizationMember.fromPersistence({
        userId: memberRow.userId,
        organizationId: memberRow.organizationId,
        role: memberRow.role as OrganizationRole,
        createdAt: memberRow.createdAt,
        updatedAt: memberRow.updatedAt,
      });
    });
    return Organization.fromPersistence({
      id: row.id,
      version: row.version,
      name: row.name,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      members,
    });
  }

  async addMember(
    organization: Organization,
    member: OrganizationMember,
  ): Promise<void> {
    if (member.organizationId !== organization.id) {
      throw new DomainException(
        'Member belongs to another organization',
        'INVALID_MEMBER',
      );
    }
    try {
      await this.db.transaction(async (tx) => {
        const row = await tx.orm.public.Organization.where({
          id: organization.id,
          version: organization.version,
        }).update({
          version: organization.version + 1,
          updatedAt: organization.updatedAt,
        });
        if (!row) {
          throw new DomainException(
            `Organization ${organization.id} was modified or deleted`,
            'CONFLICT',
          );
        }
        await tx.orm.public.OrganizationMember.create({
          userId: member.userId,
          organizationId: member.organizationId,
          role: member.role,
          createdAt: member.createdAt,
          updatedAt: member.updatedAt,
        });
      });
    } catch (error) {
      const code = this.databaseErrorCode(error);
      if (code === '23505') {
        throw new DomainException(
          `User ${member.userId} is already a member of organization ${organization.id}`,
          'DUPLICATE_ORGANIZATION_MEMBER',
        );
      }
      if (code === '23503') {
        throw new DomainException(
          `User ${member.userId} does not exist`,
          'INVALID_USER',
        );
      }
      throw error;
    }
  }

  private databaseErrorCode(error: unknown): string | undefined {
    if (!error || typeof error !== 'object') return undefined;
    if ('code' in error && typeof error.code === 'string') return error.code;
    if ('cause' in error) return this.databaseErrorCode(error.cause);
    return undefined;
  }

  async findByName(name: string): Promise<Organization | null> {
    const row = await this.db.orm.public.Organization.where({ name }).first();
    return row ? this.toOrganization(row) : null;
  }

  async findMembersByOrganizationId(organizationId: string): Promise<string[]> {
    const rows = await this.db.orm.public.OrganizationMember.where({
      organizationId,
    }).all();
    return rows.map((row) => row.userId);
  }

  private toOrganization(row: PersistedOrganizationRow): Organization {
    return Organization.fromPersistence({
      id: row.id,
      version: row.version,
      name: row.name,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}
