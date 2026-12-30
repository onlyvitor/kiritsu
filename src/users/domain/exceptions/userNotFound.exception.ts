import { DomainException } from '../../../shared/domain/exceptions/domain.exception.js';

export class UserNotFoundException extends DomainException {
  constructor(id: string) {
    super(`User ${id} not found`, 'NOT_FOUND');
  }
}
