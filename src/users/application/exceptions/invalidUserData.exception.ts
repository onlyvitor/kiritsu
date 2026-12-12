import { BadRequestException } from '@nestjs/common';

export class InvalidUserDataException extends BadRequestException {
  constructor(message: string) {
    super(message);
  }
}
