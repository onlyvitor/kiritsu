import { DomainException } from '../../../shared/domain/exceptions/domain.exception.js';

export class OrganizationNotFoundException extends DomainException {
  constructor(message: string) {
    super(message, 'NOT_FOUND');
  }
}
