import { ConflictException } from '@nestjs/common';

export class UserWasModifiedException extends ConflictException {
  constructor(id: string) {
    super(`User ${id} was modified concurrently, retry the operation`);
  }
}
