import { DomainException } from '../../../shared/domain/exceptions/domain.exception.js';

export class DuplicateOrganizationMemberException extends DomainException {
  constructor(message: string) {
    super(message, 'DUPLICATE_ORGANIZATION_MEMBER');
  }
}
