import type { User } from '../../domain/entities/user.entity.js';
import type { SystemRole } from '../../domain/entities/userRole.enum.js';

export class ResponseUserDTO {
  constructor(
    private readonly id: string,
    private readonly username: string,
    private readonly email: string,
    private readonly systemRole: SystemRole,
    private readonly createdAt: Date,
    private readonly updatedAt: Date,
  ) {}

  static from(user: User): ResponseUserDTO {
    return new ResponseUserDTO(
      user.id,
      user.username,
      user.email,
      user.systemRole,
      user.createdAt,
      user.updatedAt,
    );
  }
}
