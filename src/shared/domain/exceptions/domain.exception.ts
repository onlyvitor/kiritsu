import { ExceptionInterface } from './exception.contract.js';

export class DomainException extends Error implements ExceptionInterface {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = this.constructor.name;
  }
}
