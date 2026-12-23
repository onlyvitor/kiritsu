import { Repository } from '../../../shared/domain/repository/repository.contract.js';
import { Organization } from '../entities/organization.entity.js';
import { OrganizationMember } from '../entities/organizationMember.entity.js';

export const ORGANIZATION_REPOSITORY = Symbol('ORGANIZATION_REPOSITORY');

export interface OrganizationRepository extends Repository<Organization> {
  findById(id: string): Promise<Organization | null>;
  findAll(): Promise<Organization[]>;
  findByName(name: string): Promise<Organization | null>;
  findMembersByOrganizationId(organizationId: string): Promise<string[]>;
  findByIdWithMembers(id: string): Promise<Organization | null>;
  addMember(
    organization: Organization,
    member: OrganizationMember,
  ): Promise<void>;
}
