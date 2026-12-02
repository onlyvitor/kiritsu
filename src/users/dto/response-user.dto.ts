import { User } from '../domain/entities/user.entity.js';
import {
  OrganizationRole,
  SystemRole,
} from '../domain/entities/userRole.enum.js';

export class ResponseUserDTO {
  constructor(
    private readonly username: string,
    private readonly email: string,
    private readonly organizationRole: OrganizationRole,
    private readonly systemRole: SystemRole,
    private readonly createdAt: Date,
    private readonly updatedAt: Date,
  ) {}

  static from(user: User): ResponseUserDTO {
    return new ResponseUserDTO(
      user.username,
      user.email,
      user.organizationRole,
      user.systemRole,
      user.createdAt,
      user.updatedAt,
    );
  }
}
