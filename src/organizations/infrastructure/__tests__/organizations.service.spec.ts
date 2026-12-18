import { Organization } from '../../domain/entities/organization.entity.js';
import { OrganizationRole } from '../../domain/enums/organizationRole.enum.js';
import { DuplicateOrganizationMemberException } from '../../domain/exceptions/duplicateOrganizationMember.exception.js';
import { OrganizationNotFoundException } from '../../domain/exceptions/organizationNotFound.exception.js';
import type { OrganizationRepository } from '../../domain/repository/organization.repository.js';
import { OrganizationsService } from '../organizations.service.js';

const organizationId = '01900000-0000-7000-8000-000000000000';
const userId = '01900000-0000-7000-8000-000000000001';

describe('OrganizationsService.addMember', () => {
  const repository = { findByIdWithMembers: vi.fn(), addMember: vi.fn() };
  const service = new OrganizationsService(
    repository as unknown as OrganizationRepository,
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
  });

  it('reports an unknown organization', async () => {
    repository.findByIdWithMembers.mockResolvedValue(null);
    await expect(
      service.addMember(organizationId, { userId }),
    ).rejects.toBeInstanceOf(OrganizationNotFoundException);
  });
});
