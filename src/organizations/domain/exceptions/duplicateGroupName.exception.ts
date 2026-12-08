import { DomainException } from '../../../shared/domain.exception.js';

export class DuplicateGroupNameException extends DomainException {
  constructor(message: string) {
    super(message, 'DUPLICATE_GROUP_NAME');
  }
}
