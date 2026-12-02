import { db } from '../../prisma/db.js';
import type { Models } from '../../prisma/contract.d.js';
import { DomainException } from '../../shared/domain.exception.js';
import { User } from '../domain/entities/user.entity.js';
import {
  isOrganizationRole,
  isSystemRole,
} from '../domain/entities/userRole.js';
import { UserRepository } from '../domain/repository/user.repository.js';

export class PrismaUserRepository implements UserRepository {
  async create(entity: User): Promise<User> {
    const row = await db.orm.public.User.create({
      id: entity.id,
      email: entity.email,
      username: entity.username,
      organizationRole: entity.organizationRole,
      systemRole: entity.systemRole,
      passwordHash: entity.passwordHash,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    });
    return this.toUser(row);
  }

  async update(entity: User): Promise<void> {
    const row = await db.orm.public.User.where({ id: entity.id }).update({
      email: entity.email,
      username: entity.username,
      organizationRole: entity.organizationRole,
      systemRole: entity.systemRole,
      passwordHash: entity.passwordHash,
      updatedAt: entity.updatedAt,
    });
    if (!row) {
      throw new DomainException(
        `User ${entity.id} does not exist`,
        'NOT_FOUND',
      );
    }
  }

  async delete(entity: User): Promise<void> {
    const row = await db.orm.public.User.where({ id: entity.id }).delete();
    if (!row) {
      throw new DomainException(
        `User ${entity.id} does not exist`,
        'NOT_FOUND',
      );
    }
  }
  async findById(id: string): Promise<User | null> {
    const row = await db.orm.public.User.where({ id }).first();
    return row ? this.toUser(row) : null;
  }
  async findByEmail(email: string): Promise<User | null> {
    const row = await db.orm.public.User.where({ email }).first();
    return row ? this.toUser(row) : null;
  }

  private toUser(row: Models.public_User): User {
    if (
      !isOrganizationRole(row.organizationRole) ||
      !isSystemRole(row.systemRole)
    ) {
      throw new DomainException(
        `User row ${row.id} stores an invalid role`,
        'CORRUPTION',
      );
    }
    return User.fromPersistence({
      id: row.id,
      email: row.email,
      username: row.username,
      organizationRole: row.organizationRole,
      systemRole: row.systemRole,
      passwordHash: row.passwordHash,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}
