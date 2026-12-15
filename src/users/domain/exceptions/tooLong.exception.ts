import { DomainException } from '../../../shared/domain/exceptions/domain.exception.js';

export class TooLongException extends DomainException {
  constructor(message: string) {
    super(message, 'TOO_LONG');
  }
}
