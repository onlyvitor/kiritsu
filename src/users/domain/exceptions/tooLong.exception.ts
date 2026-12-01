import { DomainException } from '../../../shared/domain.exception.js';

export class TooLongException extends DomainException {
  constructor(message: string) {
    super(message, 'TOO_LONG');
  }
}
