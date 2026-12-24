import { Organization } from '../../domain/entities/organization.entity.js';
import { OrganizationRole } from '../../domain/enums/organizationRole.enum.js';
import { PrismaOrganizationRepository } from './prisma-organization.repository.js';

const organizationId = '01900000-0000-7000-8000-000000000000';
const userId = '01900000-0000-7000-8000-000000000001';
const date = new Date('2026-12-01T10:00:00.000Z');

describe('PrismaOrganizationRepository membership', () => {
  const organizationChain = { first: vi.fn(), update: vi.fn() };
  const memberChain = { all: vi.fn() };
  const organizationTable = { where: vi.fn(() => organizationChain) };
  const memberTable = { where: vi.fn(() => memberChain), create: vi.fn() };
  const transaction = vi.fn(
    async (callback: (tx: unknown) => Promise<unknown>) =>
      callback({
        orm: {
          public: {
            Organization: organizationTable,
            OrganizationMember: memberTable,
          },
        },
      }),
  );
  const repository = new PrismaOrganizationRepository({
    orm: {
      public: {
        Organization: organizationTable,
        OrganizationMember: memberTable,
      },
    },
    transaction,
  } as unknown as ConstructorParameters<
    typeof PrismaOrganizationRepository
  >[0]);

  beforeEach(() => vi.clearAllMocks());

  it('loads persisted members so domain duplicate checks see them', async () => {
    organizationChain.first.mockResolvedValue({
      id: organizationId,
      name: 'Kiritsu',
      createdAt: date,
      updatedAt: date,
    });
    memberChain.all.mockResolvedValue([
      {
        userId,
        organizationId,
        role: OrganizationRole.LEAD,
        createdAt: date,
        updatedAt: date,
      },
    ]);

    const organization = await repository.findByIdWithMembers(organizationId);

    expect(organization?.members[0]).toMatchObject({
      userId,
      role: OrganizationRole.LEAD,
    });
    expect(organization?.hasMember(userId)).toBe(true);
  });

  it('writes the member and organization timestamp in one transaction', async () => {
    const organization = Organization.fromPersistence({
      id: organizationId,
      name: 'Kiritsu',
      createdAt: date,
      updatedAt: date,
    });
    const member = organization.addMember(userId);
    organizationChain.update.mockResolvedValue({ id: organizationId });

    await repository.addMember(organization, member);

    expect(transaction).toHaveBeenCalledOnce();
    expect(organizationChain.update).toHaveBeenCalledWith({
      version: 1,
      updatedAt: organization.updatedAt,
    });
    expect(memberTable.create).toHaveBeenCalledWith({
      userId,
      organizationId,
      role: OrganizationRole.MEMBER,
      createdAt: member.createdAt,
      updatedAt: member.updatedAt,
    });
  });

  it('maps a concurrent duplicate insert to a domain conflict', async () => {
    const organization = Organization.fromPersistence({
      id: organizationId,
      name: 'Kiritsu',
      createdAt: date,
      updatedAt: date,
    });
    const member = organization.addMember(userId);
    organizationChain.update.mockResolvedValue({ id: organizationId });
    memberTable.create.mockRejectedValue({ code: '23505' });

    await expect(
      repository.addMember(organization, member),
    ).rejects.toMatchObject({
      code: 'DUPLICATE_ORGANIZATION_MEMBER',
    });
  });
});

describe('PrismaOrganizationRepository CRUD writes', () => {
  const chain = { update: vi.fn(), delete: vi.fn() };
  const table = { create: vi.fn(), where: vi.fn(() => chain) };
  const transaction = vi.fn(
    async (callback: (tx: unknown) => Promise<unknown>) =>
      callback({ orm: { public: { Organization: table } } }),
  );
  const repository = new PrismaOrganizationRepository({
    orm: { public: { Organization: table } },
    transaction,
  } as unknown as ConstructorParameters<
    typeof PrismaOrganizationRepository
  >[0]);
  const organization = Organization.fromPersistence({
    id: organizationId,
    name: 'Kiritsu',
    createdAt: date,
    updatedAt: date,
  });

  beforeEach(() => vi.resetAllMocks());

  it('persists the supplied fields on create', async () => {
    table.create.mockResolvedValue({
      id: organizationId,
      name: 'Kiritsu',
      createdAt: date,
      updatedAt: date,
    });
    await expect(repository.create(organization)).resolves.toMatchObject({
      id: organizationId,
      name: 'Kiritsu',
    });
    expect(table.create).toHaveBeenCalledWith({
      id: organizationId,
      name: 'Kiritsu',
      createdAt: date,
      updatedAt: date,
    });
  });

  it.each(['create', 'update'] as const)(
    '%s translates concurrent unique violations',
    async (method) => {
      const failure = { cause: { code: '23505' } };
      table.create.mockRejectedValue(failure);
      chain.update.mockRejectedValue(failure);
      await expect(repository[method](organization)).rejects.toThrow(
        'Organization with this name already exists',
      );
    },
  );

  it.each(['create', 'update'] as const)(
    '%s propagates unrelated database errors',
    async (method) => {
      const failure = new Error('Database unavailable');
      table.create.mockRejectedValue(failure);
      chain.update.mockRejectedValue(failure);
      await expect(repository[method](organization)).rejects.toBe(failure);
    },
  );

  it('reports an organization deleted before update', async () => {
    chain.update.mockResolvedValue(null);
    await expect(repository.update(organization)).rejects.toMatchObject({
      code: 'CONFLICT',
    });
  });

  it('rejects deletion with a stale version', async () => {
    chain.delete.mockResolvedValue(null);
    await expect(repository.delete(organization)).rejects.toMatchObject({
      code: 'CONFLICT',
    });
    expect(table.where).toHaveBeenCalledWith({
      id: organizationId,
      version: organization.version,
    });
  });
});
