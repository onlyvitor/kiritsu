import type { User } from '../../users/domain/entities/user.entity.js';

export class ResponseSignInDto {
  constructor(
    readonly id: string,
    private readonly username: string,
    readonly systemRole: string,
  ) {}

  static from(user: User): ResponseSignInDto {
    return new ResponseSignInDto(user.id, user.username, user.systemRole);
  }
}
