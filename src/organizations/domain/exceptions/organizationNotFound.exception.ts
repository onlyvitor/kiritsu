import { DomainException } from '../../../shared/domain.exception.js';

export class OrganizationNotFoundException extends DomainException {
  constructor(message: string) {
    super(message, 'NOT_FOUND');
  }
}
