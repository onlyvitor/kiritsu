import type { Models } from '../../../prisma/contract.d.js';
import type { Database } from '../../../prisma/db.js';
import { DomainException } from '../../../shared/domain/exceptions/domain.exception.js';
import { User } from '../../domain/entities/user.entity.js';
import { SystemRole } from '../../domain/entities/userRole.enum.js';
import type { UserRepository } from '../../domain/repository/user.repository.js';

type PersistedUserRow = Omit<
  Models.public_User,
  'groupMemberships' | 'organizationMembers'
>;

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly db: Database) {}

  async create(entity: User): Promise<User> {
    const row = await this.db.orm.public.User.create({
      id: entity.id,
      email: entity.email,
      username: entity.username,
      systemRole: entity.systemRole,
      passwordHash: entity.passwordHash,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      version: entity.version,
    });
    return this.toUser(row);
  }

  async update(entity: User): Promise<void> {
    await this.db.transaction(async (tx) => {
      const row = await tx.orm.public.User.where({ id: entity.id, version: entity.version }).update({
        email: entity.email,
        username: entity.username,
        systemRole: entity.systemRole,
        passwordHash: entity.passwordHash,
        updatedAt: entity.updatedAt,
        version: entity.version + 1,
      });

      if (!row) {
        throw new DomainException(
          `User ${entity.id} does not exist or was modified`,
          'CONFLICT',
        );
      }
    });
  }

  async delete(entity: User): Promise<void> {
    const row = await this.db.orm.public.User.where({ id: entity.id }).delete();
    if (!row) {
      throw new DomainException(
        `User ${entity.id} does not exist`,
        'NOT_FOUND',
      );
    }
  }

  async findAll(): Promise<User[]> {
    const rows = await this.db.orm.public.User.all();
    return rows.map((row) => this.toUser(row));
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.db.orm.public.User.where({ id }).first();
    return row ? this.toUser(row) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.db.orm.public.User.where({ email }).first();
    return row ? this.toUser(row) : null;
  }

  private toUser(row: PersistedUserRow): User {
    if (!Object.values(SystemRole).includes(row.systemRole as SystemRole)) {
      throw new DomainException(
        `User row ${row.id} stores an invalid role`,
        'CORRUPTION',
      );
    }
    return User.fromPersistence({
      id: row.id,
      email: row.email,
      username: row.username,
      systemRole: row.systemRole as SystemRole,
      passwordHash: row.passwordHash,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      version: row.version,
    });
  }
}
