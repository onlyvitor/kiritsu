import { DomainException } from './domain.exception.js';

export class NotNullException extends DomainException {
  constructor(message: string) {
    super(message, 'NOT_NULL');
  }
}
