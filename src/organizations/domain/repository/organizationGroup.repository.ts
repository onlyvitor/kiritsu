import { Repository } from '../../../shared/domain/repository/repository.contract.js';
import { OrganizationGroup } from '../entities/organizationGroup.entity.js';

export const ORGANIZATION_GROUP_REPOSITORY = Symbol(
  'ORGANIZATION_GROUP_REPOSITORY',
);

export interface OrganizationGroupRepository extends Repository<OrganizationGroup> {
  findById(id: string): Promise<OrganizationGroup | null>;
  findAll(): Promise<OrganizationGroup[]>;
  findByMemberId(memberId: string): Promise<OrganizationGroup[]>;
  findByOrganizationId(organizationId: string): Promise<OrganizationGroup[]>;
  addMemberToGroup(
    groupId: string,
    memberId: string,
    expectedVersion: number,
  ): Promise<void>;
  removeMemberFromGroup(
    groupId: string,
    memberId: string,
    expectedVersion: number,
  ): Promise<void>;
}
