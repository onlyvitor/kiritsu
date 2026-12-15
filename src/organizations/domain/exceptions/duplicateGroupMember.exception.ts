import { DomainException } from '../../../shared/domain/exceptions/domain.exception.js';

export class DuplicateGroupMemberException extends DomainException {
  constructor(message: string) {
    super(message, 'DUPLICATE_GROUP_MEMBER');
  }
}
