import { ConfigService } from '@nestjs/config';
import { ResponseCache } from '../../../shared/infrastructure/cache/response-cache.js';
import { Organization } from '../../domain/entities/organization.entity.js';
import { OrganizationRole } from '../../domain/enums/organizationRole.enum.js';
import { DuplicateOrganizationMemberException } from '../../domain/exceptions/duplicateOrganizationMember.exception.js';
import { OrganizationNotFoundException } from '../../domain/exceptions/organizationNotFound.exception.js';
import type { OrganizationRepository } from '../../domain/repository/organization.repository.js';
import { OrganizationCachingProxy } from '../organization-caching.proxy.js';
import { OrganizationsService } from '../organizations.service.js';

const organizationId = '01900000-0000-7000-8000-000000000000';
const userId = '01900000-0000-7000-8000-000000000001';
const cache = new OrganizationCachingProxy(
  new ResponseCache(new ConfigService({ CACHE_REDIS_URL: '' })),
);
const invalidate = vi.spyOn(cache, 'invalidate');

describe('OrganizationsService.addMember', () => {
  const repository = { findByIdWithMembers: vi.fn(), addMember: vi.fn() };
  const service = new OrganizationsService(
    repository as unknown as OrganizationRepository,
    cache,
  );

  beforeEach(() => vi.resetAllMocks());

  it('adds through the aggregate and persists the new member', async () => {
    const organization = Organization.fromPersistence({
      id: organizationId,
      name: 'Kiritsu',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    repository.findByIdWithMembers.mockResolvedValue(organization);
    repository.addMember.mockResolvedValue(undefined);

    const result = await service.addMember(organizationId, {
      userId,
      role: OrganizationRole.LEAD,
    });

    expect(repository.addMember).toHaveBeenCalledWith(
      organization,
      organization.members[0],
    );
    expect(invalidate).toHaveBeenCalledExactlyOnceWith(organizationId);
    expect(repository.addMember).toHaveBeenCalledBefore(invalidate);
    expect(result).toMatchObject({
      organizationId,
      userId,
      role: OrganizationRole.LEAD,
    });
  });

  it('rejects an existing member before writing', async () => {
    const organization = Organization.create({ name: 'Kiritsu' });
    organization.addMember(userId);
    repository.findByIdWithMembers.mockResolvedValue(organization);

    await expect(
      service.addMember(organizationId, { userId }),
    ).rejects.toBeInstanceOf(DuplicateOrganizationMemberException);
    expect(repository.addMember).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('reports an unknown organization', async () => {
    repository.findByIdWithMembers.mockResolvedValue(null);
    await expect(
      service.addMember(organizationId, { userId }),
    ).rejects.toBeInstanceOf(OrganizationNotFoundException);
  });
});

describe('OrganizationsService CRUD', () => {
  const repository = {
    findById: vi.fn(),
    findByName: vi.fn(),
    findAll: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const service = new OrganizationsService(
    repository as unknown as OrganizationRepository,
    cache,
  );
  let organization: Organization;

  beforeEach(() => {
    vi.resetAllMocks();
    organization = Organization.fromPersistence({
      id: organizationId,
      name: 'Kiritsu',
      createdAt: new Date('2026-12-01T10:00:00Z'),
      updatedAt: new Date('2026-12-01T10:00:00Z'),
    });
    repository.findById.mockResolvedValue(organization);
    repository.findByName.mockResolvedValue(null);
  });

  it('returns persisted fields in the serialized create response', async () => {
    repository.create.mockResolvedValue(organization);
    const result = await service.create({ name: 'Kiritsu' });
    expect(repository.create).toHaveBeenCalledWith(expect.any(Organization));
    expect(JSON.parse(JSON.stringify(result))).toEqual({
      id: organizationId,
      name: 'Kiritsu',
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    });
  });

  it('rejects a duplicate name before creating', async () => {
    repository.findByName.mockResolvedValue(organization);
    await expect(service.create({ name: 'Kiritsu' })).rejects.toThrow(
      'Organization with this name already exists',
    );
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('lists serializable organizations', async () => {
    repository.findAll.mockResolvedValue([organization]);
    const result = await service.findAll();
    expect(JSON.parse(JSON.stringify(result))).toEqual([
      expect.objectContaining({ id: organizationId, name: 'Kiritsu' }),
    ]);
  });

  it('returns an empty list when there are no organizations', async () => {
    repository.findAll.mockResolvedValue([]);
    await expect(service.findAll()).resolves.toEqual([]);
  });

  it('finds by the original UUID', async () => {
    await expect(service.findOne(organizationId)).resolves.toMatchObject({
      id: organizationId,
      name: 'Kiritsu',
    });
    expect(repository.findById).toHaveBeenCalledWith(organizationId);
  });

  it('renames and persists an organization', async () => {
    const result = await service.update(organizationId, { name: 'New name' });
    expect(result.name).toBe('New name');
    expect(result.updatedAt.getTime()).toBeGreaterThan(
      new Date('2026-12-01T10:00:00Z').getTime(),
    );
    expect(repository.update).toHaveBeenCalledWith(organization);
    expect(invalidate).toHaveBeenCalledExactlyOnceWith(organizationId);
    expect(repository.update).toHaveBeenCalledBefore(invalidate);
  });

  it('allows keeping the same name', async () => {
    await expect(
      service.update(organizationId, { name: 'Kiritsu' }),
    ).resolves.toMatchObject({ name: 'Kiritsu' });
    expect(repository.findByName).not.toHaveBeenCalled();
  });

  it('does not write an empty patch', async () => {
    await expect(service.update(organizationId, {})).resolves.toMatchObject({
      name: 'Kiritsu',
    });
    expect(repository.update).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('rejects renaming to another organization name', async () => {
    repository.findByName.mockResolvedValue(
      Organization.create({ name: 'Taken' }),
    );
    await expect(
      service.update(organizationId, { name: 'Taken' }),
    ).rejects.toThrow('Organization with this name already exists');
    expect(repository.update).not.toHaveBeenCalled();
    expect(organization.name).toBe('Kiritsu');
  });

  it('rejects an empty name without writing', async () => {
    await expect(
      service.update(organizationId, { name: '' }),
    ).rejects.toThrow();
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('deletes the loaded organization', async () => {
    await expect(service.remove(organizationId)).resolves.toBeUndefined();
    expect(repository.delete).toHaveBeenCalledWith(organization);
    expect(invalidate).toHaveBeenCalledExactlyOnceWith(organizationId);
    expect(repository.delete).toHaveBeenCalledBefore(invalidate);
  });

  it.each(['findOne', 'update', 'remove'] as const)(
    '%s rejects unknown organizations',
    async (method) => {
      repository.findById.mockResolvedValue(null);
      await expect(service[method](organizationId, {})).rejects.toBeInstanceOf(
        OrganizationNotFoundException,
      );
      expect(repository.update).not.toHaveBeenCalled();
      expect(repository.delete).not.toHaveBeenCalled();
    },
  );
});
