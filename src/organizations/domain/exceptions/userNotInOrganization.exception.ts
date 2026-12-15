import { DomainException } from '../../../shared/domain/exceptions/domain.exception.js';

export class UserNotInOrganizationException extends DomainException {
  constructor(message: string) {
    super(message, 'USER_NOT_IN_ORGANIZATION');
  }
}
