import { BadRequestException } from '@nestjs/common';

export class InvalidUserIdException extends BadRequestException {
  constructor(id: string) {
    super(`User id "${id}" is not a valid UUIDv7`);
  }
}
