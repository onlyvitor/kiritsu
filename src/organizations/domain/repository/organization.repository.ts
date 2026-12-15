import { Repository } from '../../../shared/domain/repository/repository.contract.js';
import { Organization } from '../entities/organization.entity.js';

export interface OrganizationRepository extends Repository<Organization> {
  findById(id: string): Promise<Organization | null>;
}
